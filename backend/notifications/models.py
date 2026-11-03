from django.conf import settings
from django.db import models





class Notification(models.Model):
    class Type(models.TextChoices):
        NOUVELLES_ANNONCES = "nouvelles_annonces", "Nouvelles annonces"
        NOUVEAU_MESSAGE = "nouveau_message", "Nouveau message"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    type_notification = models.CharField(max_length=30, choices=Type.choices)
    titre = models.CharField(max_length=200)
    corps = models.TextField(blank=True)
    url = models.CharField(max_length=300, blank=True)   # lien relatif côté front
    lu = models.BooleanField(default=False)
    cree_le = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-cree_le"]
        indexes = [models.Index(fields=["user", "lu"])]

    def __str__(self):
        return f"{'lu' if self.lu else 'non lu'} — {self.user_id} : {self.titre}"