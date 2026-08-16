from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.decorators import api_view, permission_classes
from django.shortcuts import get_object_or_404
from .models import PaiementVisite
from .serializers import PaiementVisiteSerializer, InitierPaiementSerializer
from .services import creer_facture_visite
from biens.models import Bien
import os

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
    
    # Vérifie si un paiement en attente existe déjà avec URL
    existing = PaiementVisite.objects.filter(
        user=request.user, 
        bien=bien, 
        status='en_attente'
    ).exclude(paydunya_invoice_url='').first()
    
    if existing and existing.paydunya_invoice_url:
        return Response({
            'paiement': PaiementVisiteSerializer(existing).data,
            'invoice_url': existing.paydunya_invoice_url,
            'message': 'Paiement déjà initié'
        })
    
    paiement = PaiementVisite.objects.create(
        user=request.user,
        bien=bien,
        montant=5000,
        telephone=serializer.validated_data.get('telephone', '')
    )
    
    return_url = f"{os.getenv('FRONTEND_URL', 'http://localhost:3000')}/biens/{bien.id}/reservation/retour"
    cancel_url = f"{os.getenv('FRONTEND_URL', 'http://localhost:3000')}/biens/{bien.id}"
    
    result = creer_facture_visite(paiement, return_url, cancel_url)
    
    print("🔥 Résultat final:", result)
    
    if result['success'] and result.get('invoice_url'):
        paiement.paydunya_token = result.get('token', '')
        paiement.paydunya_invoice_url = result['invoice_url']
        paiement.save()
        
        return Response({
            'paiement': PaiementVisiteSerializer(paiement).data,
            'invoice_url': result['invoice_url']
        })
    else:
        paiement.status = 'echoue'
        paiement.save()
        return Response(
            {
                'error': result.get('error', 'Erreur inconnue'),
                'details': result,
            }, 
            status=status.HTTP_400_BAD_REQUEST
        )

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def webhook_paydunya(request):
    """
    Webhook appelé par PayDunya quand un paiement est confirmé.
    """
    data = request.data
    
    # Vérifie la signature/token si nécessaire (selon doc PayDunya)
    token = data.get('data', {}).get('invoice', {}).get('token', '')
    custom_data = data.get('data', {}).get('invoice', {}).get('custom_data', {})
    paiement_id = custom_data.get('paiement_id')
    
    if not paiement_id:
        return Response({'status': 'ignored'}, status=200)
    
    try:
        paiement = PaiementVisite.objects.get(id=paiement_id)
    except PaiementVisite.DoesNotExist:
        return Response({'status': 'not_found'}, status=404)
    
    # Met à jour le statut selon la réponse PayDunya
    status_paiement = data.get('data', {}).get('invoice', {}).get('status', '')
    
    if status_paiement == 'completed':
        paiement.status = 'paye'
        paiement.save()
        
        # TODO: Envoyer email/SMS à l'agent pour confirmer la visite
        # TODO: Créer une notification dans le système
        
    elif status_paiement == 'cancelled':
        paiement.status = 'echoue'
        paiement.save()
    
    return Response({'status': 'ok'})