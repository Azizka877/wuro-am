from django.db import models
from django.contrib.auth import get_user_model
import uuid

User = get_user_model()

class PaiementVisite(models.Model):
    STATUS_CHOICES = [
        ('en_attente', 'En attente'),
        ('paye', 'Payé'),
        ('echoue', 'Échoué'),
        ('rembourse', 'Remboursé'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='paiements')
    bien = models.ForeignKey('biens.Bien', on_delete=models.CASCADE, related_name='paiements_visite')
    montant = models.PositiveIntegerField(default=5000)  # FCFA
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='en_attente')
    paydunya_token = models.CharField(max_length=255, blank=True, null=True)
    paydunya_invoice_url = models.URLField(blank=True, null=True)
    telephone = models.CharField(max_length=20, blank=True, null=True)
    date_visite = models.DateField(null=True, blank=True)
    heure_visite = models.TimeField(null=True, blank=True)
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Paiement {self.montant} FCFA - {self.status}"