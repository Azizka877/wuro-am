from django.db import models
from django.core.validators import RegexValidator
from .validators import valider_telephone

class ContactMessage(models.Model):
    SUJETS = [
        ("acheter", "Je veux acheter un bien"),
        ("vendre", "Je veux vendre un bien"),
        ("louer", "Je veux louer un bien"),
        ("autre", "Autre demande"),
    ]

    nom = models.CharField(max_length=120)
    email = models.EmailField()
    telephone = models.CharField(max_length=30, validators=[valider_telephone])
    sujet = models.CharField(max_length=20, choices=SUJETS, default="autre")
    message = models.TextField()
    traite = models.BooleanField(default=False)  # suivi interne dans l'admin
    cree_le = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-cree_le"]
        verbose_name = "message de contact"
        verbose_name_plural = "messages de contact"

    def __str__(self):
        return f"{self.nom} — {self.get_sujet_display()}"