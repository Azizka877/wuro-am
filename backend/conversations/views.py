# conversations/views.py
from rest_framework.generics import ListCreateAPIView, RetrieveUpdateDestroyAPIView
from .models import Message
from .serializers import MessageSerializer
from rest_framework import generics, permissions
from django.db.models import Q

class MessageListCreateView(generics.ListCreateAPIView):
    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        bien_id = self.request.query_params.get('bien')
        avec_id = self.request.query_params.get('avec')

        queryset = Message.objects.filter(Q(sender=user) | Q(receiver=user))
        if bien_id:
            queryset = queryset.filter(bien_id=bien_id)
        if avec_id:
            queryset = queryset.filter(Q(sender_id=avec_id) | Q(receiver_id=avec_id))

        return queryset.select_related('sender', 'receiver').order_by('created_at')

    def perform_create(self, serializer):
        """
        Sauvegarde le message avec l'expéditeur = utilisateur connecté.
        Le signal 'notify_new_message' s'occupera de l'email automatiquement.
        """
        serializer.save(sender=self.request.user)



class MessageDetailView(RetrieveUpdateDestroyAPIView):
    """PATCH = modifier le contenu, DELETE = supprimer. Auteur uniquement."""
    serializer_class = MessageSerializer

    def get_queryset(self):
        return Message.objects.filter(sender=self.request.user)