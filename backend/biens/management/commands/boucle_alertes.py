import time

from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import connection


class Command(BaseCommand):
    help = "Lance envoyer_alertes en boucle (dev uniquement). Ctrl+C pour arreter."

    def add_arguments(self, parser):
        parser.add_argument(
            "--interval",
            type=int,
            default=300,
            help="Secondes entre deux passages (defaut : 300 = 5 min).",
        )

    def handle(self, *args, **options):
        interval = options["interval"]
        self.stdout.write(self.style.SUCCESS(
            f"Boucle alertes demarree : un passage toutes les {interval} s. Ctrl+C pour arreter."
        ))
        while True:
            # Neon coupe les connexions inactives (~5 min) : on repart
            # d'une connexion neuve a chaque passage, sans etat residuel.
            connection.close()
            try:
                call_command("envoyer_alertes")
            except Exception as exc:
                self.stderr.write(self.style.ERROR(f"Erreur pendant le passage : {exc}"))
            time.sleep(interval)