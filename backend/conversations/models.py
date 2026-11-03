# conversations/models.py

from django.db import models
from django.contrib.auth import get_user_model
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.core.mail import send_mail
from notifications.models import Notification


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
    if not created:
        return

    # 1) Notification in-app → la cloche de la navbar
    Notification.objects.create(
        user=instance.receiver,
        type_notification=Notification.Type.NOUVEAU_MESSAGE,
        titre=f"Nouveau message de {instance.sender.first_name or instance.sender.email}",
        corps=instance.content[:140],
        url=f"/biens/{instance.bien_id}",   # la page où vit le ChatWidget
    )

    # 2) Email en best effort : ne doit jamais bloquer un message
    try:
        send_mail(
            subject="Nouveau message sur Wuro Am",
            message=(
                f"{instance.sender.first_name or instance.sender.email} vous a envoye un message "
                f"concernant {instance.bien.titre} :\n\n{instance.content}"
            ),
            from_email=None,   # → DEFAULT_FROM_EMAIL
            recipient_list=[instance.receiver.email],
            fail_silently=True,
        )
    except Exception:
        pass