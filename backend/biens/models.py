from django.db import models
from django.contrib.auth import get_user_model
from django.utils import timezone
from django.core.cache import cache
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver

User = get_user_model()

class Localisation(models.Model):
    ville = models.CharField(max_length=100)
    quartier = models.CharField(max_length=100, blank=True)
    region = models.CharField(max_length=100)
    latitude = models.FloatField(null=True, blank=True, help_text="Rempli automatiquement (géocodage)")
    longitude = models.FloatField(null=True, blank=True, help_text="Rempli automatiquement (géocodage)")
    
    class Meta:
        unique_together = ['ville', 'quartier']
    
    def __str__(self):
        return f"{self.quartier}, {self.ville}" if self.quartier else self.ville

class Bien(models.Model):
    TYPE_CHOICES = [
        ('appartement', 'Appartement'),
        ('villa', 'Villa'),
        ('terrain', 'Terrain'),
        ('bureau', 'Bureau'),
        ('commerce', 'Commerce'),
    ]
    
    STATUS_CHOICES = [
        ('disponible', 'Disponible'),
        ('en_negociation', 'En négociation'),
        ('vendu', 'Vendu'),
        ('loue', 'Loué'),
        ('reserve', 'Réservé'),
    ]
    TRANSACTION_CHOICES = [
        ('vente', 'Vente'),
        ('location', 'Location'),
    ]
    
    titre = models.CharField(max_length=200)
    description = models.TextField()
    prix = models.DecimalField(max_digits=15, decimal_places=0)
    type_bien = models.CharField(max_length=20, choices=TYPE_CHOICES)
    localisation = models.ForeignKey(Localisation, on_delete=models.SET_NULL, null=True, related_name='biens')
    surface = models.PositiveIntegerField(help_text="Surface en m²")
    chambres = models.PositiveIntegerField(default=0)
    salles_de_bain = models.PositiveIntegerField(default=0)
    type_transaction = models.CharField(
            max_length=10,
            choices=TRANSACTION_CHOICES,
            default='vente',
            db_index=True,
        )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='disponible')
    equipements = models.JSONField(default=list, blank=True)
    proprietaire = models.ForeignKey(User, on_delete=models.CASCADE, related_name='biens')
    agent = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='biens_agent')
    construit_en = models.PositiveIntegerField(null=True, blank=True)
    est_featured = models.BooleanField(default=False)
    date_creation = models.DateTimeField(auto_now_add=True)
    date_modification = models.DateTimeField(auto_now=True)
    video_url = models.URLField(blank=True, null=True)
    url_visite_virtuelle = models.URLField(
        blank=True, 
        null=True, 
        verbose_name="URL visite virtuelle (Matterport, Kuula...)"
    )
    is_active = models.BooleanField(default=True, db_index=True)
    deleted_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        ordering = ['-date_creation']
    
    def __str__(self):
        return self.titre
    
    
    def soft_delete(self):
        self.is_active = False
        self.deleted_at = timezone.now()
        self.save(update_fields=['is_active', 'deleted_at', 'date_modification'])
    
    def restore(self):
        self.is_active = True
        self.deleted_at = None
        self.save(update_fields=['is_active', 'deleted_at'])

class ImageBien(models.Model):
    bien = models.ForeignKey(Bien, on_delete=models.CASCADE, related_name='images')
    image = models.ImageField(upload_to='biens/%Y/%m/')
    is_principale = models.BooleanField(default=False)
    ordre = models.PositiveIntegerField(default=0)
    
    class Meta:
        ordering = ['ordre']
    
    def __str__(self):
        return f"Image {self.ordre} - {self.bien.titre}"

class Favori(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='favoris')
    bien = models.ForeignKey(Bien, on_delete=models.CASCADE, related_name='favoris')
    date_ajout = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ['user', 'bien']
    
    def __str__(self):
        return f"{self.user} → {self.bien.titre}"
    



class Avis(models.Model):
    NOTE_CHOICES = [
        (1, '1 étoile'),
        (2, '2 étoiles'),
        (3, '3 étoiles'),
        (4, '4 étoiles'),
        (5, '5 étoiles'),
    ]
    
    bien = models.ForeignKey(Bien, on_delete=models.CASCADE, related_name='avis')
    auteur = models.ForeignKey(User, on_delete=models.CASCADE, related_name='avis_donnes')
    note = models.PositiveSmallIntegerField(choices=NOTE_CHOICES)
    commentaire = models.TextField(max_length=1000)
    date_creation = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-date_creation']
        unique_together = ['bien', 'auteur']  # 1 avis max par user/bien
        verbose_name = 'Avis'
        verbose_name_plural = 'Avis'
    
    def __str__(self):
        return f"{self.auteur} → {self.bien.titre} ({self.note}★)"





class RendezVous(models.Model):
    STATUT_CHOICES = [
        ('en_attente', 'En attente'),
        ('confirme', 'Confirmé'),
        ('annule', 'Annulé'),
        ('termine', 'Terminé'),
    ]
    
    bien = models.ForeignKey('Bien', on_delete=models.CASCADE, related_name='rendez_vous')
    client = models.ForeignKey(User, on_delete=models.CASCADE, related_name='rdvs_client')
    agent = models.ForeignKey(User, on_delete=models.CASCADE, related_name='rdvs_agent')
    
    date = models.DateField()
    heure = models.TimeField()
    notes = models.TextField(blank=True)
    statut = models.CharField(max_length=20, choices=STATUT_CHOICES, default='en_attente')
    
    cree_le = models.DateTimeField(auto_now_add=True)
    modifie_le = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-date', '-heure']
        verbose_name = 'Rendez-vous'
        verbose_name_plural = 'Rendez-vous'
        constraints = [
            # Un agent ne peut pas avoir 2 RDV ACTIFS au même créneau.
            models.UniqueConstraint(
                fields=['agent', 'date', 'heure'],
                condition=models.Q(statut__in=['en_attente', 'confirme']),
                name='rdv_unique_creneau_actif',
            ),
        ]
    
    def __str__(self):
        return f"{self.client} → {self.bien.titre} ({self.date} {self.heure})"





class QuartierGuide(models.Model):
    nom = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    ville = models.CharField(max_length=100)
    description = models.TextField()
    securite = models.PositiveSmallIntegerField(default=3, help_text="Note 1-5")
    ecoles = models.TextField(blank=True, help_text="Écoles et universités à proximité")
    transport = models.TextField(blank=True, help_text="Transport en commun, axes routiers")
    prix_moyen_m2 = models.PositiveIntegerField(help_text="Prix moyen au m² en FCFA")
    image = models.ImageField(upload_to='quartiers/', blank=True, null=True)
    latitude = models.FloatField(null=True, blank=True, help_text="Ex: 14.6937 pour Dakar")
    longitude = models.FloatField(null=True, blank=True, help_text="Ex: -17.4441 pour Dakar")

    class Meta:
        ordering = ['ville', 'nom']
        verbose_name = "Guide quartier"
        constraints = [
            models.UniqueConstraint(fields=['ville', 'nom'], name='quartier_guide_unique_ville_nom'),
        ]

    def __str__(self):
        return f"{self.nom}, {self.ville}"

    def biens_actifs(self):
        """Source unique de vérité : quels biens appartiennent à ce quartier.
        Sert à la fois au compteur des cartes (biens_count) et à l'action
        /quartiers/<slug>/biens/. Toute nouvelle condition (statut, validation…)
        s'ajoute ICI et reste automatiquement cohérente des deux côtés."""
        return Bien.objects.filter(
            localisation__ville__iexact=self.ville,
            localisation__quartier__iexact=self.nom,
            is_active=True,
        )

    @property
    def biens_count(self):
        """Nombre de biens actifs du quartier, caché 5 min (anti N+1 sur les listes)."""
        cle = f"qg:biens_count:{self.slug}"
        n = cache.get(cle)
        if n is None:
            n = self.biens_actifs().count()
            cache.set(cle, n, 300)
        return n
        

class Alerte(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='alertes')
    type_transaction = models.CharField(max_length=10, blank=True)  # vente | location | '' = tout
    type_bien = models.CharField(max_length=20, blank=True)
    ville = models.CharField(max_length=100, blank=True)
    prix_min = models.PositiveIntegerField(null=True, blank=True)   # nouveau
    prix_max = models.PositiveIntegerField(null=True, blank=True)
    surface_min = models.PositiveIntegerField(null=True, blank=True)
    chambres = models.PositiveIntegerField(null=True, blank=True)   # nouveau
    telephone_whatsapp = models.CharField(max_length=20, blank=True)
    active = models.BooleanField(default=True)                      # pause/reprize
    derniere_notif = models.DateTimeField(null=True, blank=True)    # checkpoint anti-spam
    cree_le = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'type_transaction', 'type_bien', 'ville'],
                name='alerte_unique_par_user',
            )
        ]


class AlerteNotification(models.Model):
    """Journal anti-doublon : jamais 2 notifications pour le même (alerte, bien)."""
    alerte = models.ForeignKey(Alerte, on_delete=models.CASCADE, related_name='envois')
    bien = models.ForeignKey('biens.Bien', on_delete=models.CASCADE)
    notifie_le = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['alerte', 'bien'], name='notif_unique_alerte_bien')
        ] 




class Disponibilite(models.Model):
    bien = models.ForeignKey(Bien, on_delete=models.CASCADE, related_name='disponibilites')
    date = models.DateField()
    prix_nuit = models.PositiveIntegerField(help_text="Prix par nuit en FCFA")
    est_reserve = models.BooleanField(default=False)
    
    class Meta:
        unique_together = ['bien', 'date']
        ordering = ['date']
    
    def __str__(self):
        return f"{self.bien.titre} - {self.date} ({'Réservé' if self.est_reserve else 'Libre'})"


class Reservation(models.Model):
    STATUT_CHOICES = [
        ('en_attente', 'En attente'),
        ('confirme', 'Confirmé'),
        ('annule', 'Annulé'),
    ]
    
    bien = models.ForeignKey(Bien, on_delete=models.CASCADE, related_name='reservations')
    client = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reservations_client')
    date_debut = models.DateField()
    date_fin = models.DateField()
    prix_total = models.PositiveIntegerField()
    statut = models.CharField(max_length=20, choices=STATUT_CHOICES, default='en_attente')
    cree_le = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-cree_le']
    
    def __str__(self):
        return f"{self.client} - {self.bien.titre} ({self.date_debut} au {self.date_fin})"
    
    
    
    
    
    



@receiver([post_save, post_delete], sender='biens.Bien')
def invalider_compteur_quartier(sender, instance, **kwargs):
    loc_id = getattr(instance, 'localisation_id', None)
    if not loc_id:
        return
    from .models import QuartierGuide
    quartiers = QuartierGuide.objects.filter(
        ville__iexact=instance.localisation.ville,
        nom__iexact=instance.localisation.quartier,
    )
    for quartier in quartiers:
        cache.delete(f"qg:biens_count:{quartier.slug}")