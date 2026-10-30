from rest_framework.generics import CreateAPIView
from rest_framework.permissions import AllowAny
from rest_framework.throttling import ScopedRateThrottle

from .models import ContactMessage
from .serializers import ContactMessageSerializer


class EnvoyerMessageView(CreateAPIView):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    permission_classes = [AllowAny]          # formulaire public, pas d'auth requise
    throttle_classes = [ScopedRateThrottle]  # anti-spam : 10 messages/heure/IP
    throttle_scope = "contact"