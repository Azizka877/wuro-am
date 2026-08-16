from django.urls import path
from .views import PaiementListView, initier_paiement, webhook_paydunya

urlpatterns = [
    path('', PaiementListView.as_view(), name='paiements-list'),
    path('initier/', initier_paiement, name='initier-paiement'),
    path('webhook/', webhook_paydunya, name='paydunya-webhook'),
]