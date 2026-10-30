from django.urls import path

from .views import EnvoyerMessageView

urlpatterns = [
    path("", EnvoyerMessageView.as_view(), name="envoyer-message"),
]