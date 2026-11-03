from django.conf import settings
from django.db import models


class Dossier(models.Model):
    """Dossier de location réutilisable du candidat — un seul par utilisateur."""

    class Statut(models.TextChoices):
        BROUILLON = "brouillon", "Brouillon"
        COMPLET = "complet", "Complet"
        VERIFIE = "verifie", "Vérifié"  # dormant au MVP : modération admin plus tard

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="dossier")
    profession = models.CharField(max_length=120, blank=True)
    employeur = models.CharField(max_length=120, blank=True)
    revenu_mensuel = models.PositiveIntegerField(null=True, blank=True)
    statut = models.CharField(max_length=20, choices=Statut.choices, default=Statut.BROUILLON)
    cree_le = models.DateTimeField(auto_now_add=True)
    maj_le = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Dossier de location"

    def __str__(self):
        return f"Dossier de {self.user}"

    @property
    def complet(self):
        """Dossier complet = CNI présente + au moins un justificatif de revenu (bulletin ou contrat)."""
        types_presents = set(self.documents.values_list("type", flat=True))
        return "cni" in types_presents and bool(
            types_presents & {"bulletin_salaire", "contrat_travail"}
        )

    

class DocumentDossier(models.Model):
    class Type(models.TextChoices):
        CNI = "cni", "CNI / Pièce d'identité"
        CNI_GARANT = "cni_garant", "CNI du garant"
        BULLETIN_SALAIRE = "bulletin_salaire", "Bulletin de salaire"
        CONTRAT_TRAVAIL = "contrat_travail", "Contrat de travail"
        AUTRE = "autre", "Autre justificatif"

    dossier = models.ForeignKey(Dossier, on_delete=models.CASCADE, related_name="documents")
    type = models.CharField(max_length=30, choices=Type.choices)
    nom = models.CharField(max_length=120, blank=True)
    fichier = models.FileField(upload_to="dossiers/%Y/%m/")  # Cloudinary accepte les PDF sans rien changer
    televerse_le = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-televerse_le"]

    def __str__(self):
        return f"{self.get_type_display()} — {self.nom or self.pk}"
    
    
    