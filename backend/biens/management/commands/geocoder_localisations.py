# biens/management/commands/geocoder_localisations.py
# (crée les __init__.py vides dans management/ ET management/commands/)
import time
from django.core.management.base import BaseCommand
from biens.models import Localisation
from biens.services import geocoder_localisation


class Command(BaseCommand):
    help = "Géocode les localisations existantes sans coordonnées"

    def handle(self, *args, **options):
        cibles = Localisation.objects.filter(latitude__isnull=True)
        total = cibles.count()
        self.stdout.write(f"{total} localisation(s) à géocoder…")
        for i, loc in enumerate(cibles, 1):
            coords = geocoder_localisation(loc.ville, loc.quartier)
            if coords:
                loc.latitude, loc.longitude = coords
                loc.save(update_fields=["latitude", "longitude"])
                self.stdout.write(self.style.SUCCESS(f"[{i}/{total}] {loc} → {coords[0]}, {coords[1]}"))
            else:
                self.stdout.write(self.style.WARNING(f"[{i}/{total}] {loc} → introuvable"))
            time.sleep(1.1)  # respect Nominatim
        self.stdout.write(self.style.SUCCESS("Terminé."))