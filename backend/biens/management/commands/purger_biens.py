import logging
from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from biens.models import Bien

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = (
        "Purge definitivement les biens soft-deleted depuis plus de N jours : "
        "suppression des fichiers images (disque ou Cloudinary) puis hard delete."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--jours", type=int, default=30,
            help="Purge les biens soft-deleted depuis plus de ce nombre de jours (defaut : 30).",
        )
        parser.add_argument(
            "--ids", type=str, default="",
            help="Purge uniquement ces ids, separes par des virgules (ex : 12,45) — sans condition d'age.",
        )
        parser.add_argument(
            "--dry-run", action="store_true",
            help="Affiche ce qui serait purge, sans rien supprimer.",
        )

    def handle(self, *args, **options):
        jours = options["jours"]
        if jours < 1:
            raise CommandError("--jours doit etre superieur ou egal a 1.")
        dry_run = options["dry_run"]

        queryset = Bien.objects.filter(deleted_at__isnull=False)
        if options["ids"]:
            ids = [int(pk) for pk in options["ids"].split(",") if pk.strip().isdigit()]
            queryset = queryset.filter(id__in=ids)
        else:
            limite = timezone.now() - timedelta(days=jours)
            queryset = queryset.filter(deleted_at__lt=limite)

        total = queryset.count()
        if total == 0:
            self.stdout.write(self.style.SUCCESS("Rien a purger."))
            return

        self.stdout.write(f"{total} bien(s) a purger{' (dry run — rien ne sera supprime)' if dry_run else ''}.")

        purges = 0
        fichiers = 0

        for bien in queryset.iterator():
            self.stdout.write(f" - Bien #{bien.pk} « {bien.titre} » (supprime le {bien.deleted_at:%d/%m/%Y})")

            # 1. Les fichiers AVANT le hard delete :
            # une fois la ligne supprimee, les references aux fichiers disparaissent
            # en cascade -> impossible de les retrouver. Fichiers d'abord, toujours.
            for img in bien.images.all():
                if not img.image:
                    continue
                if dry_run:
                    self.stdout.write(f"     fichier a supprimer : {img.image.name}")
                    fichiers += 1
                    continue
                try:
                    img.image.delete(save=False)  # disque OU Cloudinary, selon le storage actif
                    fichiers += 1
                except Exception as exc:
                    logger.warning("Fichier non supprime pour BienImage %s : %s", img.pk, exc)
                    self.stderr.write(self.style.WARNING(f"     fichier non supprime : {img.image.name} ({exc})"))

            # 2. Hard delete de la ligne (cascade : BienImage, favoris, alerte_notifications...)
            if dry_run:
                continue
            try:
                bien.delete()
                purges += 1
            except Exception as exc:
                # Une FK en on_delete=PROTECT (messages, rendez-vous...) bloquerait ce bien :
                # on signale et on continue avec les autres.
                logger.error("Purge impossible du bien %s", bien.pk, exc_info=True)
                self.stderr.write(self.style.ERROR(f"     purge impossible (relation protegee ?) : {exc}"))

        if dry_run:
            self.stdout.write(self.style.SUCCESS(
                f"Dry run termine : {total} bien(s), {fichiers} fichier(s) concernes. Rien n'a ete modifie."
            ))
        else:
            self.stdout.write(self.style.SUCCESS(
                f"Purge terminee : {purges}/{total} bien(s) supprimes, {fichiers} fichier(s) effaces."
            ))