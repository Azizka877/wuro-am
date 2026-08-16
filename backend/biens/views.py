from rest_framework import viewsets, permissions, filters, generics
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django_filters.rest_framework import DjangoFilterBackend

from .models import Bien, Localisation, Favori, Avis
from .serializers import (
    BienListSerializer, BienDetailSerializer, 
    BienCreateUpdateSerializer, LocalisationSerializer, FavoriSerializer,
    AvisSerializer
)
from .filters import BienFilter
from conversations.models import Message
from django.db.models import Q, Count, Sum ,Avg,  Case, When, Value, IntegerField
from django.db.models.functions import Abs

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
        return Favori.objects.filter(user=self.request.user).select_related('bien__localisation')


class BienViewSet(viewsets.ModelViewSet):
    parser_classes = [MultiPartParser, FormParser]
    queryset = Bien.objects.all().select_related('localisation', 'agent', 'proprietaire').prefetch_related('images')
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = BienFilter
    search_fields = ['titre', 'description', 'localisation__ville', 'localisation__quartier']
    ordering_fields = ['prix', 'date_creation', 'surface']
    
    def get_serializer_class(self):
        if self.action == 'retrieve':
            return BienDetailSerializer
        if self.action in ['create', 'update', 'partial_update']:
            return BienCreateUpdateSerializer
        return BienListSerializer
    
    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'featured']:
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]
    
    def perform_create(self, serializer):
        serializer.save(
            proprietaire=self.request.user,
            agent=self.request.user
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
    
    @action(detail=False, methods=['get'], url_path='mes-biens', permission_classes=[permissions.IsAuthenticated])
    def mes_biens(self, request):
        biens = self.get_queryset().filter(
            Q(proprietaire=request.user) | Q(agent=request.user)
        )
        serializer = BienListSerializer(biens, many=True, context={'request': request})
        return Response(serializer.data)

    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated])
    def stats(self, request):
        biens = Bien.objects.filter(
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
        if nouveau_status not in ['disponible', 'en_negociation', 'vendu', 'reserve']:
            return Response({'error': 'Statut invalide'}, status=400)
        
        bien.status = nouveau_status
        bien.save()
        return Response({'status': 'ok', 'nouveau_status': bien.status}) 
    
    
    
    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated])
    def recommandations(self, request):
        """
        Algorithme de recommandation basé sur les favoris de l'utilisateur.
        Score : type (30) + ville (30) + prix proche (20) + surface proche (10) + chambres (10)
        """
        user = request.user
        
        # Récupérer les favoris de l'utilisateur
        favoris = Favori.objects.filter(user=user).select_related('bien__localisation')
        
        if not favoris.exists():
            # Fallback : biens featured/populaires
            biens = self.get_queryset().filter(est_featured=True, status='disponible')[:6]
            serializer = BienListSerializer(biens, many=True, context={'request': request})
            return Response(serializer.data)
        
        # Analyser les préférences
        biens_favoris = [f.bien for f in favoris]
        
        types_pref = list(set(b.type_bien for b in biens_favoris))
        villes_pref = list(set(b.localisation.ville for b in biens_favoris if b.localisation))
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