from django.contrib.auth.models import AbstractUser
from django.db import models

from core.validators import (
    validate_file_content,
    validate_file_extension,
    validate_file_size,
)


class User(AbstractUser):
    telephone = models.CharField(max_length=20, blank=True)
    whatsapp = models.CharField(max_length=20, blank=True)
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    est_agent = models.BooleanField(default=False)
    bio = models.TextField(blank=True)
    ville = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return self.get_full_name() or self.username


class VerificationStatus(models.TextChoices):
    EN_ATTENTE = 'en_attente', 'En attente'
    APPROUVE = 'approuve', 'Approuvé'
    REJETE = 'rejete', 'Refusé'


class AgentVerification(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='verification'
    )
    piece_identite = models.FileField(  # ← ImageField → FileField : PDF accepté
        upload_to='verifications/pieces/',
        validators=[validate_file_size, validate_file_extension, validate_file_content],
        verbose_name="Pièce d'identité",
    )
    carte_pro = models.FileField(  # ← ImageField → FileField : PDF accepté
        upload_to='verifications/cartes/',
        blank=True,
        null=True,
        verbose_name="Carte professionnelle",
        validators=[validate_file_size, validate_file_content],
    )
    statut = models.CharField(
        max_length=20,
        choices=VerificationStatus.choices,
        default=VerificationStatus.EN_ATTENTE
    )
    date_soumission = models.DateTimeField(auto_now_add=True)
    date_verification = models.DateTimeField(blank=True, null=True)
    commentaire_admin = models.TextField(
        blank=True,
        help_text="Raison du refus ou note interne"
    )

    class Meta:
        verbose_name = "Vérification agent"
        verbose_name_plural = "Vérifications agents"

    def __str__(self):
        return f"{self.user} — {self.statut}"