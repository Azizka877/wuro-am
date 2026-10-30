from django.urls import path
from .views import PaiementListView, initier_paiement, paiement_statut, webhook_paydunya

urlpatterns = [
    path('', PaiementListView.as_view(), name='paiements-list'),
    path('initier/', initier_paiement, name='initier-paiement'),
    path('webhook/', webhook_paydunya, name='paydunya-webhook'),
    path('statut/<uuid:paiement_id>/', paiement_statut, name='paiement-statut'),
]