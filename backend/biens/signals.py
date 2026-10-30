# biens/signals.py
from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Localisation
from .services import geocoder_localisation


@receiver(post_save, sender=Localisation)
def geocoder_localisation_auto(sender, instance, created, **kwargs):
    if created and instance.latitude is None:
        try:
            coords = geocoder_localisation(instance.ville, instance.quartier)
        except Exception:
            return  # le géocodage ne doit JAMAIS casser la création d'un bien
        if coords:
            Localisation.objects.filter(pk=instance.pk).update(
                latitude=coords[0], longitude=coords[1]
            )