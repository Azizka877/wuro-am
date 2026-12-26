import os
import requests
from django.core.cache import cache
from rest_framework import viewsets, permissions, filters,  status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from .models import Bien, Localisation, Favori, Avis, QuartierGuide, RendezVous, Alerte, Reservation, Disponibilite
from .serializers import (
    BienListSerializer, BienDetailSerializer, 
    BienCreateUpdateSerializer, LocalisationSerializer, FavoriSerializer,
    AvisSerializer, QuartierGuideSerializer, RendezVousSerializer, AlerteSerializer, ReservationSerializer, DisponibiliteSerializer
)
from django.db.models import Exists, OuterRef
from rest_framework.exceptions import PermissionDenied
from .filters import BienFilter
from conversations.models import Message
from django.db.models import Q,  Sum 
from django.shortcuts import get_object_or_404
from django.db import IntegrityError, transaction
from rest_framework.exceptions import ValidationError
from users.throttles import CreationRateThrottle
import logging  

logger = logging.getLogger(__name__)


XOF_PAR_EUR = 655.957  # Parité fixe FCFA/EUR


class LocalisationViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Localisation.objects.all()
    serializer_class = LocalisationSerializer
    pagination_class = None
    
    @action(detail=False, methods=['get'], permission_classes=[permissions.AllowAny])
    def search(self, request):
        query = request.query_params.get('search', '')
        if not query or len(query) < 2:
            return Response([])
        
        results = Localisation.objects.filter(
            Q(ville__icontains=query) | Q(quartier__icontains=query)
        ).values('id', 'ville', 'quartier', 'region').distinct()[:10]
        
        return Response(list(results))


class FavoriViewSet(viewsets.ModelViewSet):
    serializer_class = FavoriSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Favori.objects.filter(user=self.request.user).select_related(
            'bien__localisation', 'bien__agent__verification'
        ).prefetch_related('bien__images')

    def perform_create(self, serializer):
        # V-11 (audit 2026-12) : l'utilisateur est forcé côté serveur et un
        # doublon renvoie une erreur 400 propre au lieu d'un 500 (IntegrityError).
        try:
            serializer.save(user=self.request.user)
        except IntegrityError:
            raise ValidationError("Ce bien est déjà dans vos favoris.")


class BienViewSet(viewsets.ModelViewSet):
    queryset = Bien.objects.filter(is_active=True).select_related(
        'localisation', 'agent__verification', 'proprietaire'
    ).prefetch_related('images')
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = BienFilter
    search_fields = ['titre', 'description', 'localisation__ville', 'localisation__quartier']
    ordering_fields = ['prix', 'date_creation', 'surface']
    
    def get_queryset(self):
        queryset = super().get_queryset()
        # Filtre pour le comparateur (ex: ?ids=1,2,3)
        ids_param = self.request.query_params.get('ids')
        if ids_param:
            ids = [int(pk) for pk in ids_param.split(',') if pk.isdigit()][:4]
            queryset = queryset.filter(id__in=ids)
        # Anti N+1 favoris : 1 sous-requête SQL pour TOUTE la liste
        # au lieu de 1 requête par bien dans BienListSerializer
        if self.request.user.is_authenticated:
            queryset = queryset.annotate(
                est_favori_user=Exists(
                    Favori.objects.filter(user=self.request.user, bien=OuterRef('pk'))
                )
            )
        return queryset
    
    def get_serializer_class(self):
        if self.action == 'retrieve':
            return BienDetailSerializer
        if self.action in ['create', 'update', 'partial_update']:
            return BienCreateUpdateSerializer
        return BienListSerializer
    
    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'featured', 'recommandations', 'taux_change']:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]
    
    def get_throttles(self):
        # SEC-13 (audit 2026-12) : plafond dédié à la création d'annonces (spam).
        if self.action == 'create':
            return [CreationRateThrottle()]
        return super().get_throttles()
    
    def perform_create(self, serializer):
        serializer.save(
            proprietaire=self.request.user,
            agent=self.request.user
        )
    def perform_update(self, serializer):
        """Un agent ne peut modifier que ses propres biens (admin excepté)."""
        bien = self.get_object()
        user = self.request.user
        if not (user.is_staff or bien.agent == user or bien.proprietaire == user):
            raise PermissionDenied("Vous n'êtes pas autorisé à modifier ce bien.")
        serializer.save()

    def destroy(self, request, *args, **kwargs):
        """DELETE désactivé : la suppression passe par POST /biens/{id}/supprimer/ (soft delete)."""
        return Response(
            {"detail": "Suppression désactivée. Utilisez POST /biens/{id}/supprimer/ (soft delete)."},
            status=status.HTTP_405_METHOD_NOT_ALLOWED,
        )
    
    @action(detail=False, methods=['get'])
    def featured(self, request):
        biens = self.get_queryset().filter(est_featured=True, status='disponible')[:6]
        serializer = BienListSerializer(biens, many=True, context={'request': request})
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def favori(self, request, pk=None):
        bien = self.get_object()
        favori, created = Favori.objects.get_or_create(user=request.user, bien=bien)
        if not created:
            favori.delete()
            return Response({'status': 'removed'})
        return Response({'status': 'added'})

    # ─── DASHBOARD AGENT ───


    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated])
    def stats(self, request):
        biens = Bien.objects.filter(is_active=True).filter(
           Q(proprietaire=request.user) | Q(agent=request.user)
        )
        
        total_biens = biens.count()
        biens_disponibles = biens.filter(status='disponible').count()
        biens_vendus = biens.filter(status='vendu').count()
        
        messages_count = Message.objects.filter(
            Q(receiver=request.user) | Q(bien__proprietaire=request.user)
        ).count()
        
        favoris_count = Favori.objects.filter(
            bien__in=biens
        ).count()
        
        revenus = biens.filter(status='vendu').aggregate(
            total=Sum('prix')
        )['total'] or 0
        commission = int(revenus * 0.05)
        
        return Response({
            'total_biens': total_biens,
            'biens_disponibles': biens_disponibles,
            'biens_vendus': biens_vendus,
            'messages_count': messages_count,
            'favoris_count': favoris_count,
            'commission_estimee': commission,
            'revenus_total': revenus,
        })

    @action(detail=True, methods=['patch'], permission_classes=[permissions.IsAuthenticated])
    def changer_status(self, request, pk=None):
            bien = self.get_object()
            if bien.proprietaire != request.user and bien.agent != request.user:
                return Response({'error': 'Non autorisé'}, status=403)

            nouveau_status = request.data.get('status')
            if nouveau_status not in ['disponible', 'en_negociation', 'vendu', 'reserve', 'loue']:
                return Response({'error': 'Statut invalide'}, status=400)

            bien.status = nouveau_status
            bien.save()
            # Retourne le bien sérialisé → le type `api.patch<Bien>` du front devient honnête
            return Response(BienListSerializer(bien, context={'request': request}).data)
    
    
    def _vitrine_generique(self, request):
        """Fallback commun : biens featured pour visiteur sans historique."""
        biens = self.get_queryset().filter(est_featured=True, status='disponible')[:6]
        serializer = BienListSerializer(biens, many=True, context={'request': request})
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def recommandations(self, request):
        """
        Connecté + favoris → scoring personnalisé.
        Connecté sans favoris OU visiteur anonyme → vitrine générique. Jamais de 401.
        """
        if not request.user.is_authenticated:
            return self._vitrine_generique(request)

        user = request.user
        favoris = Favori.objects.filter(user=user).select_related('bien__localisation')

        if not favoris.exists():
            return self._vitrine_generique(request)
        
        # Analyser les préférences
        biens_favoris = [f.bien for f in favoris]
        
        types_pref = {b.type_bien for b in biens_favoris}
        villes_pref = {b.localisation.ville for b in biens_favoris if b.localisation}
        prix_moyen = sum(b.prix for b in biens_favoris) / len(biens_favoris)
        surface_moyenne = sum(b.surface for b in biens_favoris) / len(biens_favoris)
        chambres_moyenne = sum(b.chambres for b in biens_favoris) / len(biens_favoris)
        
        # Exclure les biens déjà favorisés ou appartenant à l'utilisateur
        ids_favoris = [b.id for b in biens_favoris]
        queryset = self.get_queryset().filter(status='disponible').exclude(
            Q(id__in=ids_favoris) | Q(proprietaire=user) | Q(agent=user)
        )
        
        # Scoring
        biens_scores = []
        for bien in queryset:
            score = 0
            
            # Type de bien (30 pts)
            if bien.type_bien in types_pref:
                score += 30
            
            # Ville (30 pts)
            if bien.localisation and bien.localisation.ville in villes_pref:
                score += 30
            
            # Prix proche (20 pts max) — dans ±25% du prix moyen
            if bien.prix > 0 and prix_moyen > 0:
                ecart_prix = abs(float(bien.prix) - float(prix_moyen)) / float(prix_moyen)
                if ecart_prix <= 0.25:
                    score += 20
                elif ecart_prix <= 0.50:
                    score += 10
            
            # Surface proche (10 pts max) — dans ±30% de la surface moyenne
            if bien.surface > 0 and surface_moyenne > 0:
                ecart_surface = abs(bien.surface - surface_moyenne) / surface_moyenne
                if ecart_surface <= 0.30:
                    score += 10
                elif ecart_surface <= 0.60:
                    score += 5
            
            # Chambres proche (10 pts)
            if bien.chambres == round(chambres_moyenne):
                score += 10
            elif abs(bien.chambres - round(chambres_moyenne)) <= 1:
                score += 5
            
            if score > 0:
                biens_scores.append((bien, score))
        
        # Trier par score décroissant puis par date
        biens_scores.sort(key=lambda x: (-x[1], -x[0].date_creation.timestamp()))
        biens_recommandes = [b[0] for b in biens_scores[:6]]
        
        # Si moins de 3 résultats, compléter avec des featured
        if len(biens_recommandes) < 3:
            existing_ids = [b.id for b in biens_recommandes] + ids_favoris
            complement = self.get_queryset().filter(
                status='disponible', est_featured=True
            ).exclude(id__in=existing_ids)[:6 - len(biens_recommandes)]
            biens_recommandes.extend(list(complement))
        
        serializer = BienListSerializer(biens_recommandes, many=True, context={'request': request})
        return Response(serializer.data)
    
    
    
  
    
    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def supprimer(self, request, pk=None):
        bien = self.get_object()

        # Vérification stricte : admin ou propriétaire/agent du bien
        if not (request.user.is_staff or bien.agent == request.user or bien.proprietaire == request.user):
            return Response(
                {"detail": "Vous n'êtes pas autorisé à supprimer ce bien."},
                status=status.HTTP_403_FORBIDDEN,
            )

        # Soft delete : le bien est dépublié, ses données et fichiers sont conservés
        bien.soft_delete()

        return Response(
            {"detail": "Le bien a été retiré avec succès."},
            status=status.HTTP_200_OK,
        )
    
    @action(detail=False, methods=['get'],
        permission_classes=[permissions.IsAuthenticated],
        url_path='mes-biens')
    def mes_biens(self, request):
        """Dashboard agent : tous les biens actifs de l'agent connecté."""
        biens = self.get_queryset().filter(
            Q(proprietaire=request.user) | Q(agent=request.user)
        ).order_by('-date_creation')

        status_param = request.query_params.get('status')
        if status_param:
            biens = biens.filter(status=status_param)

        serializer = self.get_serializer(biens, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated])
    def mes_biens_archives(self, request):
        """Pour le dashboard : voir ses biens supprimés"""
        biens = Bien.objects.filter(
            is_active=False, agent=request.user
        ).order_by('-deleted_at').select_related(
            'localisation', 'agent__verification'
        ).prefetch_related('images')
        serializer = self.get_serializer(biens, many=True)
        return Response(serializer.data)
    
    
    
    
    
    
    
    
    
    @action(detail=False, methods=['get'], url_path='taux-change')
    def taux_change(self, request):
        """
        Retourne la valeur d'1 FCFA dans chaque devise.
        Mis en cache 12h — les taux ne bougent pas vite.
        """
        taux = cache.get('taux_change')

        if taux is None:
            taux = {
                'XOF': 1.0,
                'EUR': 1 / XOF_PAR_EUR,
            }
            try:
                resp = requests.get('https://open.er-api.com/v6/latest/EUR', timeout=5)
                data = resp.json()
                if data.get('result') == 'success':
                    rates = data['rates']
                    taux['USD'] = rates['USD'] / XOF_PAR_EUR
                    taux['GBP'] = rates['GBP'] / XOF_PAR_EUR
                else:
                    raise ValueError('API error')
            except Exception:
                taux['USD'] = 1.08 / XOF_PAR_EUR
                taux['GBP'] = 0.85 / XOF_PAR_EUR

            cache.set('taux_change', taux, 60 * 60 * 12)

        return Response(taux)
    
    

class AvisViewSet(viewsets.ModelViewSet):
    serializer_class = AvisSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]
    pagination_class= None
    
    def get_queryset(self):
        queryset = Avis.objects.select_related('auteur', 'bien')
        bien_id = self.request.query_params.get('bien')
        if bien_id:
            queryset = queryset.filter(bien_id=bien_id)
        return queryset
    
    def perform_create(self, serializer):
        serializer.save(auteur=self.request.user)

    def _verifier_proprietaire(self, avis):
        """V-04/SEC-02 (audit 2026-12) : BOLA — n'importe quel inscrit pouvait
        modifier ou supprimer l'avis d'un autre (PATCH 200 / DELETE 204 vérifiés
        en production). Seul l'auteur (ou le staff pour la modération) est
        autorisé ; tout le reste reçoit 403."""
        user = self.request.user
        if not (user.is_staff or avis.auteur == user):
            raise PermissionDenied(
                "Seul l'auteur d'un avis peut le modifier ou le supprimer."
            )

    def perform_update(self, serializer):
        self._verifier_proprietaire(serializer.instance)
        serializer.save()

    def perform_destroy(self, instance):
        self._verifier_proprietaire(instance)
        instance.delete()



class RendezVousViewSet(viewsets.ModelViewSet):
    serializer_class = RendezVousSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return RendezVous.objects.all()
        # Agent voit ses RDV, client voit ses RDV
        return RendezVous.objects.filter(Q(agent=user) | Q(client=user))
    
    def perform_create(self, serializer):
        bien_id = self.request.data.get('bien')
        bien = get_object_or_404(Bien, id=bien_id)
        serializer.save(
            client=self.request.user,
            agent=bien.agent or bien.proprietaire
        )
    
    @action(detail=True, methods=['post'])
    def confirmer(self, request, pk=None):
        rdv = self.get_object()
        if rdv.agent != request.user and not request.user.is_staff:
            return Response({"detail": "Non autorisé"}, status=403)
        rdv.statut = 'confirme'
        rdv.save()
        return Response({"detail": "Rendez-vous confirmé"})
    
    @action(detail=True, methods=['post'])
    def annuler(self, request, pk=None):
        rdv = self.get_object()
        if rdv.agent != request.user and rdv.client != request.user and not request.user.is_staff:
            return Response({"detail": "Non autorisé"}, status=403)
        rdv.statut = 'annule'
        rdv.save()
        return Response({"detail": "Rendez-vous annulé"})
    
    
    STATUTS_ACTIFS = ["en_attente", "confirme"]  # ⚠️ mêmes valeurs que le modèle

    @action(detail=False, methods=["get"], url_path="ma-demande")
    def ma_demande(self, request):
        """Dernière demande de visite du client connecté pour un bien donné."""
        bien_id = request.query_params.get("bien")
        if not bien_id:
            return Response({"error": "Paramètre 'bien' requis."}, status=400)

        rdv = (RendezVous.objects
               .filter(bien_id=bien_id, client=request.user)
               .order_by("-id")
               .first())

        if rdv is None:
            return Response({"a_demande": False})

        return Response({
            "a_demande": True,
            "statut": rdv.statut,
            "rendez_vous_id": rdv.id,
            "date": str(rdv.date),
            "heure": str(rdv.heure),
        })





class QuartierGuideViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = QuartierGuide.objects.all()
    serializer_class = QuartierGuideSerializer
    pagination_class = None
    lookup_field = 'slug'

    @action(detail=True, methods=['get'])
    def biens(self, request, slug=None):
        """Biens actifs du quartier — source unique de vérité : biens_actifs()."""
        quartier = self.get_object()
        biens = quartier.biens_actifs().select_related(
            'localisation', 'agent__verification'
        ).prefetch_related('images')
        if request.user.is_authenticated:
            biens = biens.annotate(
                est_favori_user=Exists(
                    Favori.objects.filter(user=request.user, bien=OuterRef('pk'))
                )
            )

        page = self.paginate_queryset(biens)
        if page is not None:
            serializer = BienListSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)
        serializer = BienListSerializer(biens, many=True, context={'request': request})
        return Response(serializer.data)
    




class AlerteViewSet(viewsets.ModelViewSet):
    serializer_class = AlerteSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Alerte.objects.filter(user=self.request.user)
    
    def perform_create(self, serializer):
        try:
            serializer.save(user=self.request.user)
        except IntegrityError:
            raise ValidationError("Vous avez déjà une alerte avec ces critères.")




class DisponibiliteViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = DisponibiliteSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None
    
    def get_queryset(self):
        queryset = Disponibilite.objects.filter(est_reserve=False)
        bien_id = self.request.query_params.get('bien')
        if bien_id:
            queryset = queryset.filter(bien_id=bien_id)
        return queryset


class ReservationViewSet(viewsets.ModelViewSet):
    serializer_class = ReservationSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return Reservation.objects.all()
        return Reservation.objects.filter(client=user)
    
    def perform_create(self, serializer):
        serializer.save(client=self.request.user)
    
    @action(detail=True, methods=['post'])
    def annuler(self, request, pk=None):
        reservation = self.get_object()
        if reservation.client != request.user and not request.user.is_staff:
            return Response({"detail": "Non autorisé"}, status=403)
        
        # Libérer les dates
        Disponibilite.objects.filter(
            bien=reservation.bien,
            date__range=[reservation.date_debut, reservation.date_fin]
        ).update(est_reserve=False)
        
        reservation.statut = 'annule'
        reservation.save()
        return Response({"detail": "Réservation annulée"})




