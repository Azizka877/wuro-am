from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import api_view, permission_classes
from django.shortcuts import get_object_or_404
from django.db import transaction
from .models import PaiementVisite
from .serializers import PaiementVisiteSerializer, InitierPaiementSerializer
from .services import creer_facture_visite, verifier_statut_paydunya, creer_rdv_apres_paiement
from biens.models import Bien, RendezVous
import hmac
import os
from datetime import timedelta
from django.utils import timezone


class PaiementListView(generics.ListAPIView):
    serializer_class = PaiementVisiteSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return PaiementVisite.objects.filter(user=self.request.user)



@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def initier_paiement(request):
    serializer = InitierPaiementSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    bien = get_object_or_404(Bien, id=serializer.validated_data['bien_id'])
    date_visite = serializer.validated_data['date']
    heure_visite = serializer.validated_data['heure']
    
    
    if bien.agent is None:
        return Response(
            {'error': "Ce bien n'a pas d'agent assigné. La visite en ligne sera bientôt disponible."},
            status=400,
        )
    
    
    # 🔒 Créneau encore libre ? On ne laisse JAMAIS payer pour un créneau pris.
    # SEC-12 (audit 2026-12) : vérification-puis-action non atomique — deux
    # requêtes simultanées pouvaient franchir le contrôle avant la première
    # écriture et payer le même créneau. Le verrou sur la ligne du bien sérialise
    # les initiations concurrentes pour ce bien.
    with transaction.atomic():
        Bien.objects.select_for_update().get(pk=bien.pk)
        if RendezVous.objects.filter(
            agent=bien.agent, date=date_visite, heure=heure_visite,
            statut__in=['en_attente', 'confirme'],
        ).exists():
            return Response(
                {'error': "Ce créneau vient d'être pris. Choisissez un autre horaire."},
                status=400,
            )

        recent = timezone.now() - timedelta(hours=2)

        # Nettoyage : les vieux en_attente deviennent echoue (pas de "en attente" éternel dans l'historique)
        PaiementVisite.objects.filter(
            user=request.user, bien=bien, status='en_attente', created_at__lt=recent,
        ).update(status='echoue')

        existing = PaiementVisite.objects.filter(
            user=request.user, bien=bien, status='en_attente',
            created_at__gte=recent,
        ).exclude(paydunya_invoice_url='').first()

        if existing:
            if existing.date_visite == date_visite and existing.heure_visite == heure_visite:
                return Response({'paiement': PaiementVisiteSerializer(existing).data,
                                 'invoice_url': existing.paydunya_invoice_url})
            existing.status = 'echoue'
            existing.save(update_fields=['status'])

        paiement = PaiementVisite.objects.create(
            user=request.user,
            bien=bien,
            montant=5000,
            telephone=serializer.validated_data.get('telephone', ''),
            date_visite=date_visite,
            heure_visite=heure_visite,
            notes=serializer.validated_data.get('notes', ''),
        )

    front = os.getenv('FRONTEND_URL', 'http://localhost:3000')
    return_url = f"{front}/biens/{bien.id}/reservation/retour?ref={paiement.id}"
    cancel_url = return_url

    result = creer_facture_visite(paiement, return_url, cancel_url)

    if result['success'] and result.get('invoice_url'):
        paiement.paydunya_token = result.get('token', '')
        paiement.paydunya_invoice_url = result['invoice_url']
        paiement.save()
        return Response({
            'paiement': PaiementVisiteSerializer(paiement).data,
            'invoice_url': result['invoice_url'],
        })

    paiement.status = 'echoue'
    paiement.save()
    return Response({'error': result.get('error', 'Erreur inconnue')},
                    status=status.HTTP_400_BAD_REQUEST)




@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def webhook_paydunya(request):
    invoice = request.data.get('data', {}).get('invoice', {})
    token = invoice.get('token', '')
    paiement_id = invoice.get('custom_data', {}).get('paiement_id')

    if not paiement_id:
        return Response({'status': 'ignored'}, status=200)

    try:
        paiement = PaiementVisite.objects.get(id=paiement_id)
    except PaiementVisite.DoesNotExist:
        return Response({'status': 'not_found'}, status=404)

    # 🔒 le webhook ne vaut QUE pour le token stocké à l'initiation
    # SEC-11 (audit 2026-12) : comparaison en temps constant (hmac.compare_digest)
    # — encodée en bytes : compare_digest n'accepte que l'ASCII côté str.
    if not paiement.paydunya_token or (
        token and not hmac.compare_digest(
            token.encode(), paiement.paydunya_token.encode()
        )
    ):
        return Response({'status': 'ignored'}, status=200)

    etat = verifier_statut_paydunya(paiement.paydunya_token)  # ← toujours le token stocké
    if etat is None:
        # V-13/SEC-11 (audit 2026-12) : PayDunya injoignable — on ne croit
        # AUCUN statut du payload. Les anciens états « cancelled/failed » du
        # corps permettaient à un attaquant de faire échouer les paiements en
        # attente d'autres utilisateurs pendant une panne. Tout doute =
        # pending_verification ; seuls les statuts vérifiés serveur sont appliqués.
        return Response({'status': 'pending_verification'}, status=200)
        
    if etat == 'completed' and paiement.status != 'paye':
        # 1️⃣ d'abord le statut (le helper exige status='paye')
        paiement.status = 'paye'
        paiement.save()
        # 2️⃣ ensuite le RDV (idempotent)
        creer_rdv_apres_paiement(paiement)
        # TODO: notification agent
    elif etat in ('cancelled', 'failed') and paiement.status == 'en_attente':
        paiement.status = 'echoue'
        paiement.save()
        # ⬅️ PAS de création de RDV ici : paiement non abouti = pas de visite

    return Response({'status': 'ok'})



@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def paiement_statut(request, paiement_id):
    """Le front vérifie ICI — jamais auprès de PayDunya directement."""
    # ⬅️ anti-IDOR : user=request.user — on ne lit que SES paiements
    paiement = get_object_or_404(PaiementVisite, id=paiement_id, user=request.user)

    # Si le webhook n'est pas encore passé, on interroge PayDunya (serveur → serveur)
    if paiement.status == 'en_attente' and paiement.paydunya_token:
        etat = verifier_statut_paydunya(paiement.paydunya_token)
        if etat == 'completed':
            paiement.status = 'paye'
            paiement.save()
            # 2️⃣ le RDV naît ICI aussi — double entrée idempotente
            # (webhook ET statut : les deux doivent pouvoir créer le RDV)
            creer_rdv_apres_paiement(paiement)
        elif etat in ('cancelled', 'failed'):
            paiement.status = 'echoue'
            paiement.save()

    return Response({'status': paiement.status, 'bien_id': paiement.bien_id})