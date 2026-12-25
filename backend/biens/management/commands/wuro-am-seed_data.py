"""Seed Wuro Am — catalogue immobilier sénégalais réaliste, avec vraies images.

Comportement :
  1. PURGE tous les biens existants (favoris, avis, RDV, paiements de visite
     suivent en cascade) et tente de supprimer les fichiers distants
     (Cloudinary) de chaque image avant l'effacement ;
  2. recree 12 biens reels (Dakar, Saly, Thies, Ziguinchor, Saint-Louis)
     avec de vraies photos, dont 6 en vedette pour la page d'accueil ;
  3. idempotent : relancer = base remise a neuf, jamais de doublons.

Apres le seed, pour purger les fichiers Cloudinary restants (anciens tests) :
    python manage.py deleteorphanedmedia

Usage :
    python manage.py seed_data

Comptes de demo (recrees si absents) :
    proprietaire : demo_proprio / demo1234
    agent        : demo_agent / demo1234
"""
import time
from io import BytesIO

import requests
from django.core.files import File
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from PIL import Image

from biens.models import Localisation, Bien, ImageBien

User = get_user_model()

# ---------------------------------------------------------------------------
# Localisations (get_or_create : celles deja en base sont reutilisees)
# ---------------------------------------------------------------------------
LOCALISATIONS = [
    {"ville": "Dakar", "quartier": "Almadies", "region": "Dakar"},
    {"ville": "Dakar", "quartier": "Sacré-Cœur", "region": "Dakar"},
    {"ville": "Dakar", "quartier": "Mermoz", "region": "Dakar"},
    {"ville": "Dakar", "quartier": "Yoff", "region": "Dakar"},
    {"ville": "Dakar", "quartier": "Médina", "region": "Dakar"},
    {"ville": "Mbour", "quartier": "Saly", "region": "Thiès"},
    {"ville": "Thiès", "quartier": "", "region": "Thiès"},
    {"ville": "Ziguinchor", "quartier": "", "region": "Ziguinchor"},
    {"ville": "Saint-Louis", "quartier": "", "region": "Saint-Louis"},
]

# ---------------------------------------------------------------------------
# Catalogue : 12 biens, 6 en vedette (la home affiche 6 biens featured)
# ---------------------------------------------------------------------------
BIENS = [
    {
        "titre": "Villa contemporaine avec piscine — Almadies",
        "description": (
            "Superbe villa d'architecte aux Almadies : volumes lumineux, séjour "
            "double hauteur, cuisine américaine équipée, suite parentale avec "
            "dressing. Piscine à débordement, terrasse en teck, garage double. "
            "Quartier calme et sécurisé, à 5 minutes de la corniche ouest."
        ),
        "prix": 185_000_000, "type_bien": "villa", "type_transaction": "vente",
        "loc": ("Dakar", "Almadies"), "surface": 350, "chambres": 5,
        "salles_de_bain": 4, "construit_en": 2021, "est_featured": True,
        "equipements": ["Piscine", "Climatisation", "Garage double", "Terrasse", "Gardien", "Groupe électrogène"],
        "images": [
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/d7ccd4844518.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/cf0873749f1a.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/9b4673077b7a.jpg",
        ],
    },
    {
        "titre": "Villa R+1 familiale — Sacré-Cœur 2",
        "description": (
            "Belle villa R+1 dans une rue calme de Sacré-Cœur 2 : salon cathédrale, "
            "4 chambres dont une suite au rez-de-chaussée, cuisine extérieure et "
            "buanderie. Cour plantée, parking 2 véhicules, proche lycée français "
            "et commerces du quartier."
        ),
        "prix": 78_000_000, "type_bien": "villa", "type_transaction": "vente",
        "loc": ("Dakar", "Sacré-Cœur"), "surface": 240, "chambres": 4,
        "salles_de_bain": 3, "construit_en": 2019, "est_featured": True,
        "equipements": ["Climatisation", "Cour intérieure", "Parking", "Cuisine extérieure"],
        "images": [
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/b2668cfa601b.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/c9ac27fb4510.jpg",
        ],
    },
    {
        "titre": "Appartement 3 chambres vue océan — Almadies",
        "description": (
            "Au 6e étage d'une résidence sécurisée : appartement traversant avec "
            "vue imprenable sur l'océan, séjour ouvert sur balcon filant, 3 chambres "
            "climatisées, cuisine équipée. Piscine collective, ascenseur et parking "
            "souterrain. Idéal investissement locatif haut standing."
        ),
        "prix": 65_000_000, "type_bien": "appartement", "type_transaction": "vente",
        "loc": ("Dakar", "Almadies"), "surface": 140, "chambres": 3,
        "salles_de_bain": 2, "construit_en": 2022, "est_featured": True,
        "equipements": ["Vue mer", "Climatisation", "Ascenseur", "Piscine collective", "Parking sous-sol"],
        "images": [
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/27cee593ca72.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/d862735d3cc8.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/d1dfd126300a.jpg",
        ],
    },
    {
        "titre": "Villa de vacances avec piscine — Saly",
        "description": (
            "Nichée dans la station balnéaire de Saly, cette villa de vacances offre "
            "piscine privée, jardin tropical et accès plage à pied. Entièrement "
            "meublée et équipée, parfaite pour séjours longs ou location saisonnière. "
            "Résidence avec gardiennage 24/7."
        ),
        "prix": 2_800_000, "type_bien": "villa", "type_transaction": "location",
        "loc": ("Mbour", "Saly"), "surface": 260, "chambres": 4,
        "salles_de_bain": 3, "construit_en": 2020, "est_featured": True,
        "equipements": ["Piscine privée", "Meublé", "Jardin tropical", "Accès plage", "Gardien 24/7"],
        "images": [
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/64a8534052d9.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/bd50650a5762.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/3bbbf12c4f5b.jpg",
        ],
    },
    {
        "titre": "Appartement standing 2 chambres — Mermoz",
        "description": (
            "Résidence récente à Mermoz : appartement lumineux de 2 chambres avec "
            "dressing, cuisine aménagée, balcon. Ascenseur, interphone vidéo, "
            "parking privatif. À deux pas des commerces de l'avenue Cheikh Anta Diop."
        ),
        "prix": 32_000_000, "type_bien": "appartement", "type_transaction": "vente",
        "loc": ("Dakar", "Mermoz"), "surface": 110, "chambres": 2,
        "salles_de_bain": 2, "construit_en": 2021, "est_featured": False,
        "equipements": ["Ascenseur", "Interphone vidéo", "Parking privatif", "Climatisation", "Dressing"],
        "images": [
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/d999311efe30.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/11f1efabcad0.jpg",
        ],
    },
    {
        "titre": "Studio meublé moderne — Yoff",
        "description": (
            "Studio entièrement meublé et climatisé, idéal jeune actif ou étudiant : "
            "coin nuit, kitchenette équipée, salle d'eau moderne. Fibre optique "
            "disponible. Quartier Yoff Atité, proche de l'aéroport Blaise-Diagne "
            "des routes et de la plage de Yoff."
        ),
        "prix": 250_000, "type_bien": "appartement", "type_transaction": "location",
        "loc": ("Dakar", "Yoff"), "surface": 45, "chambres": 1,
        "salles_de_bain": 1, "construit_en": 2018, "est_featured": False,
        "equipements": ["Meublé", "Climatisation", "Fibre optique", "Kitchenette équipée"],
        "images": [
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/f35af5128713.png",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/d9700a380574.jpg",
        ],
    },
    {
        "titre": "Terrain viabilisé 500 m² — Thiès centre",
        "description": (
            "Terrain plat et viabilisé de 500 m² dans un quartier résidentiel en "
            "pleine expansion de Thiès : titre foncier disponible, eau et électricité "
            "en bordure, voirie accessible. Idéal pour maison familiale ou "
            "immeuble R+2."
        ),
        "prix": 15_000_000, "type_bien": "terrain", "type_transaction": "vente",
        "loc": ("Thiès", ""), "surface": 500, "chambres": 0,
        "salles_de_bain": 0, "construit_en": None, "est_featured": False,
        "equipements": ["Titre foncier", "Viabilisé", "Voirie accessible"],
        "images": [
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/bc92aac09d02.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/eedafa54890e.jpg",
        ],
    },
    {
        "titre": "Terrain 1000 m² bord de mer — Saly Portudal",
        "description": (
            "Rare : terrain de 1000 m² avec accès direct à la plage de Saly Portudal. "
            "Bail emphytéotique convertible, adapté à un projet de villa de luxe, "
            "de résidence ou de petite structure hôtelière. Vue océan "
            "panoramique, zone calme et recherchée."
        ),
        "prix": 45_000_000, "type_bien": "terrain", "type_transaction": "vente",
        "loc": ("Mbour", "Saly"), "surface": 1000, "chambres": 0,
        "salles_de_bain": 0, "construit_en": None, "est_featured": True,
        "equipements": ["Vue mer", "Accès plage direct", "Bail convertible"],
        "images": [
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/14210b0a9d33.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/817c3490583a.jpg",
        ],
    },
    {
        "titre": "Maison familiale avec jardin — Ziguinchor",
        "description": (
            "Grande maison familiale en Casamance : jardin arboré de manguiers, "
            "véranda couverte, 5 chambres spacieuses. Forage d'eau et groupe "
            "électrogène inclus. Quartier résidentiel très calme, à 10 minutes "
            "du centre de Ziguinchor."
        ),
        "prix": 38_000_000, "type_bien": "villa", "type_transaction": "vente",
        "loc": ("Ziguinchor", ""), "surface": 320, "chambres": 5,
        "salles_de_bain": 3, "construit_en": 2017, "est_featured": False,
        "equipements": ["Jardin arboré", "Forage", "Véranda", "Groupe électrogène", "Parking multiple"],
        "images": [
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/5cfb40949b65.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/132e9639a516.jpg",
        ],
    },
    {
        "titre": "Plateau de bureaux 300 m² — Dakar Plateau",
        "description": (
            "Dans un immeuble d'affaires du Plateau : plateau de 300 m² entièrement "
            "aménageable, climatisation centralisée, fibre dédiée. Accès sécurisé "
            "24/7, deux ascenseurs, places de parking. Proche de l'avenue Léopold "
            "Sédar Senghor et des institutions bancaires."
        ),
        "prix": 145_000_000, "type_bien": "bureau", "type_transaction": "vente",
        "loc": ("Dakar", "Sacré-Cœur"), "surface": 300, "chambres": 0,
        "salles_de_bain": 4, "construit_en": 2023, "est_featured": False,
        "equipements": ["Climatisation centralisée", "Fibre dédiée", "Ascenseur", "Gardiennage 24/7", "Parking"],
        "images": [
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/47db4bf88165.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/d08a6e733bb0.jpg",
        ],
    },
    {
        "titre": "Local commercial avec vitrine — Médina",
        "description": (
            "Local de 60 m² avec grande vitrine sur rue passante de la Médina : "
            "idéal boutique, quincaillerie ou restauration. Arrière-boutique et "
            "sanitaires. Forte densité de passage, parking moto facile."
        ),
        "prix": 800_000, "type_bien": "commerce", "type_transaction": "location",
        "loc": ("Dakar", "Médina"), "surface": 60, "chambres": 0,
        "salles_de_bain": 1, "construit_en": 2015, "est_featured": False,
        "equipements": ["Grande vitrine", "Arrière-boutique", "Sanitaires"],
        "images": [
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/6a01831c2526.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/51f98b1f65b8.jpg",
        ],
    },
    {
        "titre": "Maison de charme coloniale — Île de Saint-Louis",
        "description": (
            "Authentique maison coloniale restaurée sur l'île de Saint-Louis, "
            "classée au patrimoine de l'UNESCO : hauts plafonds, murs ocres, patio "
            "ombragé. Meublée avec goût, parfaite pour séjours touristiques ou "
            "location longue durée. À quelques pas du pont Faidherbe."
        ),
        "prix": 450_000, "type_bien": "villa", "type_transaction": "location",
        "loc": ("Saint-Louis", ""), "surface": 160, "chambres": 3,
        "salles_de_bain": 2, "construit_en": 1935, "est_featured": True,
        "equipements": ["Meublé", "Patio", "Architecture coloniale", "Centre-ville"],
        "images": [
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/de836e1497ab.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/c9741123c273.jpg",
            "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/5d5104b1c98e.jpg",
        ],
    },
]


def telecharger_image(url, essais=3):
    """Télécharge l'image, la normalise en JPEG et retourne un File prêt."""
    for i in range(essais):
        try:
            rep = requests.get(
                url, timeout=30, headers={"User-Agent": "Mozilla/5.0"}
            )
            rep.raise_for_status()
            img = Image.open(BytesIO(rep.content))
            img = img.convert("RGB")
            if img.width > 1600:  # limite la taille des fichiers Cloudinary
                img.thumbnail((1600, 1600))
            tampon = BytesIO()
            img.save(tampon, format="JPEG", quality=85)
            tampon.seek(0)
            return File(tampon)
        except Exception:
            if i == essais - 1:
                raise
            time.sleep(2)


class Command(BaseCommand):
    help = "Purge les biens existants puis crée 12 biens réels du Sénégal avec de vraies images."

    def handle(self, *args, **options):
        self.stdout.write(self.style.NOTICE("=== Seed Wuro Am — catalogue immobilier ==="))

        self._purger_biens()

        proprio, agent = self._creer_utilisateurs()

        localisations = {}
        for loc in LOCALISATIONS:
            obj, _ = Localisation.objects.get_or_create(
                ville=loc["ville"], quartier=loc["quartier"],
                defaults={"region": loc["region"]},
            )
            localisations[(loc["ville"], loc["quartier"])] = obj
        self.stdout.write(self.style.SUCCESS(f"Localisations prêtes : {len(localisations)}"))

        nb_biens = nb_images = 0
        for data in BIENS:
            loc = localisations[data["loc"]]
            bien = Bien.objects.create(
                titre=data["titre"],
                description=data["description"],
                prix=data["prix"],
                type_bien=data["type_bien"],
                type_transaction=data["type_transaction"],
                localisation=loc,
                surface=data["surface"],
                chambres=data["chambres"],
                salles_de_bain=data["salles_de_bain"],
                status="disponible",
                equipements=data["equipements"],
                proprietaire=proprio,
                agent=agent,
                construit_en=data["construit_en"],
                est_featured=data["est_featured"],
            )
            nb_biens += 1
            nb_images += self._attacher_images(bien, data["images"])
            vedette = " [VEDETTE]" if data["est_featured"] else ""
            self.stdout.write(self.style.SUCCESS(f"  + {bien.titre}{vedette}"))

        self.stdout.write(self.style.SUCCESS(
            f"\nTerminé : {nb_biens} biens créés, {nb_images} images attachées "
            f"({Bien.objects.filter(est_featured=True).count()} en vedette)."
        ))
        self.stdout.write(self.style.NOTICE(
            "Comptes de démo : demo_proprio / demo1234 et demo_agent / demo1234"
        ))
        self.stdout.write(self.style.NOTICE(
            "Pensez ensuite à : python manage.py deleteorphanedmedia "
            "(nettoie les fichiers Cloudinary orphelins)."
        ))

    # ------------------------------------------------------------------ purge
    def _purger_biens(self):
        """Supprime les images (fichiers distants inclus) puis les biens."""
        total_images = 0
        for image in ImageBien.objects.select_related("bien").iterator():
            try:
                image.image.delete(save=False)  # supprime le fichier Cloudinary
            except Exception:
                pass  # chemin local disparu ou déjà absent : on continue
            total_images += 1
        total, details = Bien.objects.all().delete()
        nb_biens = details.get("biens.Bien", 0) if isinstance(details, dict) else total
        self.stdout.write(self.style.WARNING(
            f"Purge : {nb_biens} bien(s) supprimé(s), "
            f"{total_images} image(s) effacée(s)."
        ))

    # ------------------------------------------------------------- utilisateurs
    def _creer_utilisateurs(self):
        proprio, _ = User.objects.get_or_create(
            username="demo_proprio",
            defaults={
                "email": "demo@wuroam.sn",
                "first_name": "Moussa",
                "last_name": "Diallo",
                "telephone": "+221 77 123 45 67",
                "ville": "Dakar",
            },
        )
        if not proprio.password.startswith("pbkdf2"):
            proprio.set_password("demo1234")
            proprio.save()

        agent, _ = User.objects.get_or_create(
            username="demo_agent",
            defaults={
                "email": "agent@wuroam.sn",
                "first_name": "Aminata",
                "last_name": "Sow",
                "telephone": "+221 77 987 65 43",
                "ville": "Dakar",
                "est_agent": True,
            },
        )
        if not agent.password.startswith("pbkdf2"):
            agent.set_password("demo1234")
            agent.save()
        return proprio, agent

    # ------------------------------------------------------------------ images
    def _attacher_images(self, bien, urls):
        """Télécharge chaque image ; la 1re devient l'image principale."""
        nb = 0
        slug = bien.titre.split(" — ")[0].lower()[:30].replace(" ", "-")
        for ordre, url in enumerate(urls):
            try:
                fichier = telecharger_image(url)
                image = ImageBien(bien=bien, is_principale=(ordre == 0), ordre=ordre)
                image.image.save(f"{slug}-{ordre}.jpg", fichier, save=True)
                nb += 1
            except Exception as exc:
                self.stdout.write(self.style.WARNING(
                    f"    image KO ({bien.titre} #{ordre}) : {str(exc)[:70]}"
                ))
        return nb 