# conversations/models.py

from django.db import models
from django.contrib.auth import get_user_model
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.core.mail import send_mail

User = get_user_model()

class Message(models.Model):
    bien = models.ForeignKey('biens.Bien', on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages')
    receiver = models.ForeignKey(User, on_delete=models.CASCADE, related_name='received_messages')
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"{self.sender} → {self.receiver}: {self.content[:30]}"


# ==========================================
# SIGNAL : Notification par email à la création d'un message
# ==========================================

@receiver(post_save, sender=Message)
def notify_new_message(sender, instance, created, **kwargs):
    """
    Envoie un email au destinataire quand un nouveau message est créé.
    Déclenché automatiquement après l'enregistrement d'un Message.
    """
    if created and not instance.is_read:
        try:
            send_mail(
                subject=f"Nouveau message sur Wuro Am",
                message=f"{instance.sender.username} vous a envoyé un message concernant {instance.bien.titre}",
                from_email="noreply@wuroam.sn",
                recipient_list=[instance.receiver.email],
                fail_silently=True,
            )
            print(f"✅ Email envoyé à {instance.receiver.email}")
        except Exception as e:
            print(f"❌ Erreur lors de l'envoi de l'email : {e}")