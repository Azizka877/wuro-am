from django.core.mail import send_mail
from django.core.management.base import BaseCommand
from django.utils import timezone

from django.conf import settings  
from biens.models import Alerte, AlerteNotification, Bien
from notifications.models import Notification
from urllib.parse import urlencode

LIMITE_PAR_ALERTE = 20


class Command(BaseCommand):
    help = "Envoie par email les nouvelles annonces correspondant aux alertes actives."

    def handle(self, *args, **options):
        maintenant = timezone.now()
        total = 0

        for alerte in Alerte.objects.filter(active=True).select_related("user"):
            nouveaux = self.biens_pour_alerte(alerte)
            if not nouveaux:
                continue
            try:
                self.envoyer_email(alerte, nouveaux)
            except Exception as exc:
                # rien n'est marqué → tout sera retenté au prochain passage
                self.stderr.write(self.style.ERROR(f"Alerte #{alerte.id} : echec envoi ({exc})"))
                continue
            for bien in nouveaux:
                AlerteNotification.objects.get_or_create(alerte=alerte, bien=bien)
                # Créer une notification pour chaque bien trouvé
                Notification.objects.create(
                    user=alerte.user,
                    type_notification=Notification.Type.NOUVELLES_ANNONCES,
                    titre=f"{len(nouveaux)} nouveau(x) bien(s) pour votre alerte",
                    corps=self.resume_biens(nouveaux),
                    url=self.url_recherche(alerte),
                )
            alerte.derniere_notif = maintenant
            alerte.save(update_fields=["derniere_notif"])
            total += len(nouveaux)
            self.stdout.write(self.style.SUCCESS(
                f"Alerte #{alerte.id} -> {alerte.user.email} : {len(nouveaux)} bien(s)"))

        self.stdout.write(self.style.SUCCESS(f"Termine : {total} notification(s)."))

    def biens_pour_alerte(self, alerte):
        qs = Bien.objects.filter(status="disponible", is_active=True, deleted_at__isnull=True)
        if alerte.type_transaction:
            qs = qs.filter(type_transaction=alerte.type_transaction)
        if alerte.type_bien:
            qs = qs.filter(type_bien=alerte.type_bien)
        if alerte.ville:
            qs = qs.filter(localisation__ville__iexact=alerte.ville)
        if alerte.prix_min:
            qs = qs.filter(prix__gte=alerte.prix_min)
        if alerte.prix_max:
            qs = qs.filter(prix__lte=alerte.prix_max)
        if alerte.surface_min:
            qs = qs.filter(surface__gte=alerte.surface_min)
        if alerte.chambres:
            qs = qs.filter(chambres__gte=alerte.chambres)
        dernier = alerte.derniere_notif or alerte.cree_le
        return qs.filter(date_creation__gt=dernier).order_by("-date_creation")[:LIMITE_PAR_ALERTE]
        #                    ↑ SEUL point restant : le grep n°1 tranche entre date_creation et cree_le

    def envoyer_email(self, alerte, biens):
        base_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000")
        lignes = []
        for bien in biens:
            prix = f"{int(bien.prix):,}".replace(",", " ")
            details = []
            if bien.surface:
                details.append(f"{int(bien.surface)} m2")
            if bien.chambres:
                details.append(f"{bien.chambres} ch.")
            d = f" ({', '.join(details)})" if details else ""
            lignes.append(f"• {bien.titre}{d} — {prix} FCFA\n  {base_url}/biens/{bien.pk}")
        send_mail(
            subject=f"Wuro Am : {len(biens)} nouveau(x) bien(s) pour votre alerte",
            message=(
                f"Bonjour {alerte.user.first_name or ''},\n\n"
                f"{len(biens)} nouveau(x) bien(s) correspondent a votre recherche :\n\n"
                + "\n".join(lignes)
                + "\n\nA bientot sur Wuro Am !"
            ),
            from_email=None,
            recipient_list=[alerte.user.email],
            fail_silently=False,
        )
    
    
    def resume_biens(self, biens):
        lignes = []
        for bien in biens[:5]:
            prix = f"{int(bien.prix):,}".replace(",", " ")
            lignes.append(f"{bien.titre} — {prix} FCFA")
        if len(biens) > 5:
            lignes.append(f"... et {len(biens) - 5} autre(s)")
        return "\n".join(lignes)

    def url_recherche(self, alerte):
        params = {}
        if alerte.type_transaction:
            params["type_transaction"] = alerte.type_transaction
        if alerte.type_bien:
            params["type_bien"] = alerte.type_bien
        if alerte.ville:
            params["ville"] = alerte.ville
        if alerte.prix_min:
            params["prix_min"] = alerte.prix_min
        if alerte.prix_max:
            params["prix_max"] = alerte.prix_max
        if alerte.surface_min:
            params["surface_min"] = alerte.surface_min
        if alerte.chambres:
            params["chambres"] = alerte.chambres
        return f"/biens?{urlencode(params)}" if params else "/biens"