"""Suite de non-régression de l'audit de sécurité (décembre 2026).

Chaque test rejoue un scénario d'attaque documenté dans les rapports d'audit
après correctif : le scénario doit maintenant échouer (403/400/...), et les
parcours normaux doivent continuer de fonctionner.

Exécution sans PostgreSQL ni Cloudinary :
    cd backend
    DJANGO_SETTINGS_MODULE=local_test_settings python manage.py test test_audit -v 2
"""
from datetime import date, timedelta
from io import BytesIO
import os
from unittest import mock

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image as PILImage
from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from biens.models import Avis, Bien, Disponibilite, Localisation
from monagence import settings as reglages_production
from paiements.models import PaiementVisite

User = get_user_model()

MOT_DE_PASSE = "MotDePasseSolide123!"


def png_bytes() -> bytes:
    buf = BytesIO()
    PILImage.new("RGB", (8, 8), "red").save(buf, format="PNG")
    return buf.getvalue()


class BaseAudit(APITestCase):
    """Base commune : deux comptes, un bien, cache vidé (throttles isolés)."""

    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.agent = User.objects.create_user(
            username="agent_a", email="agent_a@test.local",
            password=MOT_DE_PASSE, est_agent=True,
        )
        self.visiteur = User.objects.create_user(
            username="visiteur_b", email="visiteur_b@test.local",
            password=MOT_DE_PASSE,
        )
        self.localisation = Localisation.objects.create(
            ville="Dakar", quartier="Almadies", region="Dakar"
        )
        self.bien = Bien.objects.create(
            titre="Villa de test", description="Description de test",
            prix=100_000_000, type_bien="villa", localisation=self.localisation,
            surface=200, chambres=3, salles_de_bain=2,
            proprietaire=self.agent, agent=self.agent,
        )


# ─────────────────────────── SEC-03 : est_agent ──────────────────────────────

class TestAutoProclamationAgent(BaseAudit):

    def test_est_agent_ignore_a_l_inscription(self):
        """SEC-03 : « est_agent » envoyé à l'inscription est ignoré — personne
        ne devient agent sans passer par la vérification."""
        reponse = self.client.post("/api/auth/register/", {
            "username": "nouveau_x", "email": "nx@test.local",
            "password": MOT_DE_PASSE, "est_agent": True,
        }, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        self.assertFalse(User.objects.get(username="nouveau_x").est_agent)

    def test_inscription_sans_est_agent_fonctionne(self):
        reponse = self.client.post("/api/auth/register/", {
            "username": "nouveau_y", "email": "ny@test.local",
            "password": MOT_DE_PASSE,
        }, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)


# ─────────────────────── V-04 / SEC-02 : BOLA sur les avis ───────────────────

class TestBolaAvis(BaseAudit):

    def setUp(self):
        super().setUp()
        self.avis = Avis.objects.create(
            bien=self.bien, auteur=self.visiteur, note=5, commentaire="Très bien"
        )

    def test_modification_par_un_tiers_refusee(self):
        self.client.force_authenticate(self.agent)
        reponse = self.client.patch(
            f"/api/avis/{self.avis.id}/", {"commentaire": "HACKED PAR A"}, format="json"
        )
        self.assertEqual(reponse.status_code, status.HTTP_403_FORBIDDEN)
        self.avis.refresh_from_db()
        self.assertEqual(self.avis.commentaire, "Très bien")

    def test_suppression_par_un_tiers_refusee(self):
        self.client.force_authenticate(self.agent)
        reponse = self.client.delete(f"/api/avis/{self.avis.id}/")
        self.assertEqual(reponse.status_code, status.HTTP_403_FORBIDDEN)
        self.assertTrue(Avis.objects.filter(pk=self.avis.pk).exists())

    def test_deplacement_vers_un_autre_bien_refuse(self):
        autre_bien = Bien.objects.create(
            titre="Second bien", description="d", prix=5_000_000, type_bien="terrain",
            localisation=self.localisation, surface=100,
            proprietaire=self.agent, agent=self.agent,
        )
        self.client.force_authenticate(self.visiteur)
        reponse = self.client.patch(
            f"/api/avis/{self.avis.id}/", {"bien": autre_bien.id}, format="json"
        )
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)
        self.avis.refresh_from_db()
        self.assertEqual(self.avis.bien_id, self.bien.id)

    def test_auteur_peut_modifier_son_avis(self):
        self.client.force_authenticate(self.visiteur)
        reponse = self.client.patch(
            f"/api/avis/{self.avis.id}/", {"commentaire": "Revu : superbe"}, format="json"
        )
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.avis.refresh_from_db()
        self.assertEqual(self.avis.commentaire, "Revu : superbe")

    def test_staff_peut_supprimer_pour_moderation(self):
        admin = User.objects.create_user(
            username="staff_m", email="staff@test.local", password=MOT_DE_PASSE, is_staff=True,
        )
        self.client.force_authenticate(admin)
        reponse = self.client.delete(f"/api/avis/{self.avis.id}/")
        self.assertEqual(reponse.status_code, status.HTTP_204_NO_CONTENT)

    def test_avis_sur_son_proprio_bien_refuse(self):
        """SEC-09 : l'agent/propriétaire ne peut pas s'auto-évaluer."""
        self.client.force_authenticate(self.agent)
        reponse = self.client.post("/api/avis/", {
            "bien": self.bien.id, "note": 5, "commentaire": "Mes biens sont les meilleurs",
        }, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)


# ────────────────────────── V-11 : POST /api/favoris/ ────────────────────────

class TestFavoris(BaseAudit):

    def test_creation_avec_utilisateur_force(self):
        self.client.force_authenticate(self.visiteur)
        reponse = self.client.post("/api/favoris/", {"bien_id": self.bien.id}, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        self.assertTrue(
            self.visiteur.favoris.filter(bien=self.bien).exists()
        )

    def test_bien_inexistant_rejete(self):
        self.client.force_authenticate(self.visiteur)
        reponse = self.client.post("/api/favoris/", {"bien_id": 99999}, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)

    def test_doublon_rejete_proprement(self):
        self.client.force_authenticate(self.visiteur)
        self.client.post("/api/favoris/", {"bien_id": self.bien.id}, format="json")
        reponse = self.client.post("/api/favoris/", {"bien_id": self.bien.id}, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)


# ──────────────────────────── SEC-08 : fiche détail ──────────────────────────

class TestExpositionDetailBien(BaseAudit):

    def test_anonyme_ne_voit_ni_proprietaire_ni_metadonnees(self):
        reponse = self.client.get(f"/api/biens/{self.bien.id}/")
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertIsNone(reponse.data.get("proprietaire"))
        self.assertIsNone(reponse.data.get("proprietaire_id"))
        self.assertNotIn("deleted_at", reponse.data)
        self.assertNotIn("date_modification", reponse.data)
        self.assertNotIn("is_active", reponse.data)

    def test_le_proprietaire_se_voit_lui_meme(self):
        self.client.force_authenticate(self.agent)
        reponse = self.client.get(f"/api/biens/{self.bien.id}/")
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertTrue(reponse.data.get("proprietaire"))
        self.assertEqual(reponse.data.get("proprietaire_id"), self.agent.id)


# ─────────────────── V-13 / SEC-11 : webhook PayDunya ────────────────────────

class TestWebhookPaydunya(BaseAudit):

    def setUp(self):
        super().setUp()
        self.paiement = PaiementVisite.objects.create(
            user=self.visiteur, bien=self.bien, montant=5000,
            status="en_attente", paydunya_token="tok-secret-123",
        )
        self.payload = {
            "data": {"invoice": {
                "token": "tok-secret-123",
                "custom_data": {"paiement_id": str(self.paiement.id)},
            }}
        }

    def _envoyer(self, statut_payload, token="tok-secret-123"):
        corps = dict(self.payload)
        corps["data"]["invoice"]["token"] = token
        corps["data"]["invoice"]["status"] = statut_payload
        return self.client.post("/api/paiements/webhook/", corps, format="json")

    @mock.patch("paiements.views.verifier_statut_paydunya", return_value=None)
    def test_paydunya_injoignable_aucun_statut_applique(self, _mock):
        """V-13 : en cas de panne PayDunya, un « failed » annoncé par le payload
        n'est plus cru — le paiement reste en attente."""
        reponse = self._envoyer("failed")
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.assertEqual(reponse.data["status"], "pending_verification")
        self.paiement.refresh_from_db()
        self.assertEqual(self.paiement.status, "en_attente")

    @mock.patch("paiements.views.verifier_statut_paydunya", return_value=None)
    def test_cancelled_annonce_non_cru_lors_d_une_panne(self, _mock):
        reponse = self._envoyer("cancelled")
        self.assertEqual(reponse.data["status"], "pending_verification")
        self.paiement.refresh_from_db()
        self.assertEqual(self.paiement.status, "en_attente")

    @mock.patch("paiements.views.verifier_statut_paydunya", return_value="completed")
    def test_statut_verifie_serveur_applicatif(self, _mock):
        reponse = self._envoyer("peu_importe")
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        self.paiement.refresh_from_db()
        self.assertEqual(self.paiement.status, "paye")

    @mock.patch("paiements.views.verifier_statut_paydunya")
    def test_token_faux_ignores_sans_verification(self, mock_verif):
        reponse = self._envoyer("completed", token="token-forgé")
        self.assertEqual(reponse.data["status"], "ignored")
        mock_verif.assert_not_called()
        self.paiement.refresh_from_db()
        self.assertEqual(self.paiement.status, "en_attente")


# ───────────────────── V-09 : validation des vocaux ──────────────────────────

class TestVocal(BaseAudit):

    def _envoyer_message(self, fichier):
        return self.client.post("/api/messages/", {
            "bien": self.bien.id, "receiver": self.agent.id, "fichier_audio": fichier,
        }, format="multipart")

    def setUp(self):
        super().setUp()
        self.client.force_authenticate(self.visiteur)

    def test_exe_renomme_rejete(self):
        exe = SimpleUploadedFile("vocal.exe", b"MZ\x90\x00fake", content_type="application/octet-stream")
        reponse = self._envoyer_message(exe)
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)

    def test_fichier_surdimensionne_rejete(self):
        gros = SimpleUploadedFile("vocal.webm", b"x" * (5 * 1024 * 1024 + 1), content_type="audio/webm")
        reponse = self._envoyer_message(gros)
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)

    @mock.patch(
        "conversations.serializers.cloudinary.uploader.upload",
        return_value={"secure_url": "https://res.cloudinary.com/test/vocal.webm"},
    )
    def test_vocal_valide_accepte(self, _mock):
        vocal = SimpleUploadedFile("vocal.webm", b"\x1aE\xdf\xa3webm", content_type="audio/webm")
        reponse = self._envoyer_message(vocal)
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)


# ────────────── SEC-04 / V-10 : documents du dossier de location ─────────────

class TestDocumentsDossier(BaseAudit):

    def setUp(self):
        super().setUp()
        self.client.force_authenticate(self.visiteur)

    def _envoyer(self, fichier, type_doc="cni"):
        return self.client.post("/api/dossiers/ajouter_document/", {
            "type": type_doc, "fichier": fichier,
        }, format="multipart")

    def test_exe_renomme_pdf_rejete(self):
        exe = SimpleUploadedFile("document.pdf", b"MZ\x90\x00pas-un-pdf", content_type="application/pdf")
        reponse = self._envoyer(exe)
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)

    def test_png_dissimule_en_pdf_rejete(self):
        falsifie = SimpleUploadedFile("document.pdf", png_bytes(), content_type="application/pdf")
        reponse = self._envoyer(falsifie)
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)

    def test_txt_renomme_jpg_rejete(self):
        faux = SimpleUploadedFile("photo.jpg", b"du texte, pas une image", content_type="image/jpeg")
        reponse = self._envoyer(faux)
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)

    def test_png_valide_accepte(self):
        image = SimpleUploadedFile("cni.png", png_bytes(), content_type="image/png")
        reponse = self._envoyer(image)
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)


# ───────────────── SEC-12 : réservation atomique des créneaux ────────────────

class TestReservations(BaseAudit):

    def setUp(self):
        super().setUp()
        base = date.today() + timedelta(days=10)
        for decalage in range(3):
            Disponibilite.objects.create(
                bien=self.bien, date=base + timedelta(days=decalage), prix_nuit=10000,
            )
        self.debut = base
        self.fin = base + timedelta(days=2)

    def test_creation_reserve_les_dates(self):
        self.client.force_authenticate(self.visiteur)
        reponse = self.client.post("/api/reservations/", {
            "bien": self.bien.id, "date_debut": str(self.debut), "date_fin": str(self.fin),
        }, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_201_CREATED)
        bloquées = Disponibilite.objects.filter(
            bien=self.bien, date__range=[self.debut, self.fin], est_reserve=True
        ).count()
        # plage inclusive [debut, fin] = 3 nuits pour base → base+2
        self.assertEqual(bloquées, 3)

    def test_dates_deja_reservees_rejetees(self):
        self.client.force_authenticate(self.visiteur)
        corps = {"bien": self.bien.id, "date_debut": str(self.debut), "date_fin": str(self.fin)}
        self.client.post("/api/reservations/", corps, format="json")
        reponse = self.client.post("/api/reservations/", corps, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_400_BAD_REQUEST)


# ────────────── V-01 / SEC-01 : origine sur refresh et logout ────────────────

class TestVerificationOrigine(BaseAudit):

    def _connecter(self):
        reponse = self.client.post("/api/auth/login/", {
            "username": "visiteur_b", "password": MOT_DE_PASSE,
        }, format="json")
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)
        return reponse

    @override_settings(CORS_ALLOWED_ORIGINS=["https://wuro-am.vercel.app"])
    def test_refresh_origine_forgeree_refusee(self):
        self._connecter()
        reponse = self.client.post(
            "/api/auth/refresh/", {},
            HTTP_ORIGIN="https://wuro-am-attaque-test.vercel.app",
        )
        self.assertEqual(reponse.status_code, status.HTTP_403_FORBIDDEN)

    @override_settings(CORS_ALLOWED_ORIGINS=["https://wuro-am.vercel.app"])
    def test_refresh_origine_legitimee_acceptee(self):
        self._connecter()
        reponse = self.client.post(
            "/api/auth/refresh/", {}, HTTP_ORIGIN="https://wuro-am.vercel.app"
        )
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)

    def test_refresh_sans_origine_accepte_client_non_navigateur(self):
        self._connecter()
        reponse = self.client.post("/api/auth/refresh/")
        self.assertEqual(reponse.status_code, status.HTTP_200_OK)

    def test_logout_origine_forgeree_refusee(self):
        self._connecter()
        reponse = self.client.post(
            "/api/auth/logout/", {},
            HTTP_ORIGIN="https://wuro-am-attaque-test.vercel.app",
        )
        self.assertEqual(reponse.status_code, status.HTTP_403_FORBIDDEN)


# ─────────────────────── V-05 : throttling de connexion ──────────────────────

class TestThrottlingAuth(BaseAudit):

    def test_429_des_la_onzieme_connexion_erronee(self):
        for _ in range(10):
            self.client.post("/api/auth/login/", {
                "username": "visiteur_b", "password": "MauvaisMotDePasse123!",
            }, format="json")
        reponse = self.client.post("/api/auth/login/", {
            "username": "visiteur_b", "password": "MauvaisMotDePasse123!",
        }, format="json")
        self.assertEqual(reponse.status_code, 429)


# ──────────────── Réglages de production (V-01, V-05, V-12, SEC-13) ──────────

class TestReglagesProduction(TestCase):
    """Vérifie monagence/settings.py avec ses VALEURS PAR DÉFAUT (sans les
    ajustements de l'environnement de test) : on recharge le module après avoir
    retiré les variables posées par local_test_settings."""

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        import importlib
        os.environ.pop("CACHE_BACKEND", None)  # ← tester le DÉFAUT (database)
        importlib.reload(reglages_production)

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        import importlib
        os.environ["CACHE_BACKEND"] = "locmem"
        importlib.reload(reglages_production)
        os.environ["CACHE_BACKEND"] = "locmem"

    def test_regex_cors_vide_par_defaut(self):
        self.assertEqual(reglages_production.CORS_ALLOWED_ORIGIN_REGEXES, [])

    def test_regex_cors_active_uniquement_si_env(self):
        self.assertNotIn(
            "wuro-am.*", str(reglages_production.CORS_ALLOWED_ORIGIN_REGEXES)
        )

    def test_cache_partage_par_defaut(self):
        backend = reglages_production.CACHES["default"]["BACKEND"]
        self.assertEqual(backend, "django.core.cache.backends.db.DatabaseCache")
        self.assertEqual(reglages_production.CACHES["default"]["LOCATION"], "wuro_cache_table")

    def test_paydunya_sandbox_par_defaut(self):
        self.assertIn("sandbox-api", reglages_production.PAYDUNYA_BASE_URL)

    def test_throttling_global_configure(self):
        classes = reglages_production.REST_FRAMEWORK["DEFAULT_THROTTLE_CLASSES"]
        self.assertIn("rest_framework.throttling.AnonRateThrottle", classes)
        self.assertIn("rest_framework.throttling.UserRateThrottle", classes)
        taux = reglages_production.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]
        self.assertIn("creation", taux)
        self.assertIn("user", taux)
