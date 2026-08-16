from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

class Localisation(models.Model):
    ville = models.CharField(max_length=100)
    quartier = models.CharField(max_length=100, blank=True)
    region = models.CharField(max_length=100)
    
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
    
    titre = models.CharField(max_length=200)
    description = models.TextField()
    prix = models.DecimalField(max_digits=15, decimal_places=0)
    type_bien = models.CharField(max_length=20, choices=TYPE_CHOICES)
    localisation = models.ForeignKey(Localisation, on_delete=models.SET_NULL, null=True, related_name='biens')
    surface = models.PositiveIntegerField(help_text="Surface en m²")
    chambres = models.PositiveIntegerField(default=0)
    salles_de_bain = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='disponible')
    equipements = models.JSONField(default=list, blank=True)
    proprietaire = models.ForeignKey(User, on_delete=models.CASCADE, related_name='biens')
    agent = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='biens_agent')
    construit_en = models.PositiveIntegerField(null=True, blank=True)
    est_featured = models.BooleanField(default=False)
    date_creation = models.DateTimeField(auto_now_add=True)
    date_modification = models.DateTimeField(auto_now=True)
    url_visite_virtuelle = models.URLField(
        blank=True, 
        null=True, 
        verbose_name="URL visite virtuelle (Matterport, Kuula...)"
    )
    
    class Meta:
        ordering = ['-date_creation']
    
    def __str__(self):
        return self.titre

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