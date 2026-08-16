import os
import requests
from io import BytesIO
from django.core.files import File
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.conf import settings
from PIL import Image, ImageDraw, ImageFont
from biens.models import Localisation, Bien, ImageBien

User = get_user_model()


class Command(BaseCommand):
    help = "Peuple la base de données avec 12 biens fictifs au Sénégal + images"

    def handle(self, *args, **kwargs):
        self.stdout.write(self.style.NOTICE("🌱 Démarrage du seeding Wuro Am..."))

        # ─── 1. Créer un utilisateur de démo ───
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

        self.stdout.write(self.style.SUCCESS(f"✅ Utilisateurs créés : {proprio}, {agent}"))

        # ─── 2. Créer les localisations ───
        locs_data = [
            {"ville": "Dakar", "quartier": "Médina", "region": "Dakar"},
            {"ville": "Dakar", "quartier": "Almadies", "region": "Dakar"},
            {"ville": "Dakar", "quartier": "Yoff", "region": "Dakar"},
            {"ville": "Dakar", "quartier": "Ngor", "region": "Dakar"},
            {"ville": "Dakar", "quartier": "Plateau", "region": "Dakar"},
            {"ville": "Dakar", "quartier": "Mermoz", "region": "Dakar"},
            {"ville": "Thiès", "quartier": "", "region": "Thiès"},
            {"ville": "Thiès", "quartier": "Kayar", "region": "Thiès"},
            {"ville": "Saint-Louis", "quartier": "", "region": "Saint-Louis"},
            {"ville": "Mbour", "quartier": "Saly", "region": "Thiès"},
            {"ville": "Ziguinchor", "quartier": "", "region": "Ziguinchor"},
        ]

        localisations = {}
        for loc in locs_data:
            obj, _ = Localisation.objects.get_or_create(
                ville=loc["ville"],
                quartier=loc["quartier"],
                defaults={"region": loc["region"]},
            )
            key = f"{loc['ville']}_{loc['quartier']}" if loc["quartier"] else loc["ville"]
            localisations[key] = obj

        self.stdout.write(self.style.SUCCESS(f"✅ {len(locs_data)} localisations créées"))

        # ─── 3. Données des biens ───
        biens_data = [
            {
                "titre": "Villa moderne 4 chambres - Médina",
                "description": "Magnifique villa contemporaine avec jardin intérieur, garage double et terrasse panoramique. Quartier calme et sécurisé.",
                "prix": 45_000_000,
                "type_bien": "villa",
                "loc_key": "Dakar_Médina",
                "surface": 200,
                "chambres": 4,
                "salles_de_bain": 3,
                "status": "disponible",
                "equipements": ["Climatisation", "Parking", "Gardien", "Terrasse", "Jardin"],
                "construit_en": 2020,
                "est_featured": True,
                "image_seed": "villa-medina-01",
            },
            {
                "titre": "Appartement luxueux 3 chambres - Almadies",
                "description": "Appartement haut standing avec vue sur l'océan, cuisine équipée, salon spacieux et accès piscine collective.",
                "prix": 28_000_000,
                "type_bien": "appartement",
                "loc_key": "Dakar_Almadies",
                "surface": 150,
                "chambres": 3,
                "salles_de_bain": 2,
                "status": "disponible",
                "equipements": ["Climatisation", "Parking", "Piscine", "Cuisine équipée"],
                "construit_en": 2022,
                "est_featured": True,
                "image_seed": "appart-almadies-02",
            },
            {
                "titre": "Terrain 500m² à Thiès",
                "description": "Terrain plat et viabilisé, idéal pour construction résidentielle. Proche de la route principale et des commodités.",
                "prix": 15_000_000,
                "type_bien": "terrain",
                "loc_key": "Thiès",
                "surface": 500,
                "chambres": 0,
                "salles_de_bain": 0,
                "status": "disponible",
                "equipements": ["Viabilisé", "Titre foncier"],
                "construit_en": None,
                "est_featured": False,
                "image_seed": "terrain-thies-03",
            },
            {
                "titre": "Duplex 5 chambres avec piscine - Saly",
                "description": "Somptueux duplex dans la station balnéaire de Saly. Piscine privée, jardin tropical, proche de la plage.",
                "prix": 85_000_000,
                "type_bien": "villa",
                "loc_key": "Mbour_Saly",
                "surface": 350,
                "chambres": 5,
                "salles_de_bain": 4,
                "status": "disponible",
                "equipements": ["Climatisation", "Parking", "Piscine", "Jardin", "Terrasse", "Gardien"],
                "construit_en": 2021,
                "est_featured": True,
                "image_seed": "duplex-saly-04",
            },
            {
                "titre": "Studio meublé moderne - Yoff",
                "description": "Studio entièrement meublé idéal pour investissement locatif ou jeune actif. Proche de l'aéroport et des plages.",
                "prix": 8_500_000,
                "type_bien": "appartement",
                "loc_key": "Dakar_Yoff",
                "surface": 45,
                "chambres": 1,
                "salles_de_bain": 1,
                "status": "disponible",
                "equipements": ["Meublé", "Climatisation", "Internet"],
                "construit_en": 2019,
                "est_featured": False,
                "image_seed": "studio-yoff-05",
            },
            {
                "titre": "Villa traditionnelle rénovée - Ngor",
                "description": "Charmante villa sénégalaise rénovée avec goût. Matériaux locaux, patio central, ambiance authentique insulaire.",
                "prix": 65_000_000,
                "type_bien": "villa",
                "loc_key": "Dakar_Ngor",
                "surface": 180,
                "chambres": 3,
                "salles_de_bain": 2,
                "status": "disponible",
                "equipements": ["Patio", "Terrasse", "Gardien", "Cuisine extérieure"],
                "construit_en": 2015,
                "est_featured": True,
                "image_seed": "villa-ngor-06",
            },
            {
                "titre": "Appartement 2 chambres - Saint-Louis",
                "description": "Bel appartement dans l'ancienne ville historique de Saint-Louis. Architecture coloniale, hauts plafonds, charme unique.",
                "prix": 18_000_000,
                "type_bien": "appartement",
                "loc_key": "Saint-Louis",
                "surface": 90,
                "chambres": 2,
                "salles_de_bain": 1,
                "status": "disponible",
                "equipements": ["Climatisation", "Balcon"],
                "construit_en": 2010,
                "est_featured": False,
                "image_seed": "appart-sl-07",
            },
            {
                "titre": "Bureau commercial - Plateau",
                "description": "Espace de bureau premium au cœur du Plateau. Open space modulable, salle de réunion, réception sécurisée 24/7.",
                "prix": 120_000_000,
                "type_bien": "bureau",
                "loc_key": "Dakar_Plateau",
                "surface": 300,
                "chambres": 0,
                "salles_de_bain": 4,
                "status": "disponible",
                "equipements": ["Climatisation centralisée", "Parking", "Ascenseur", "Gardiennage 24/7", "Générateur"],
                "construit_en": 2023,
                "est_featured": False,
                "image_seed": "bureau-plateau-08",
            },
            {
                "titre": "Terrain 1000m² bord de mer - Saly",
                "description": "Exceptionnel terrain de 1000m² avec accès direct à la plage. Opportunité rare pour hôtel, villa de luxe ou résidence.",
                "prix": 45_000_000,
                "type_bien": "terrain",
                "loc_key": "Mbour_Saly",
                "surface": 1000,
                "chambres": 0,
                "salles_de_bain": 0,
                "status": "disponible",
                "equipements": ["Vue mer", "Accès plage", "Titre foncier"],
                "construit_en": None,
                "est_featured": True,
                "image_seed": "terrain-saly-09",
            },
            {
                "titre": "Villa 6 chambres avec jardin - Ziguinchor",
                "description": "Grande villa familiale en Casamance. Jardin arboré de manguiers, forage, quartier résidentiel très tranquille.",
                "prix": 55_000_000,
                "type_bien": "villa",
                "loc_key": "Ziguinchor",
                "surface": 400,
                "chambres": 6,
                "salles_de_bain": 4,
                "status": "disponible",
                "equipements": ["Jardin", "Forage", "Climatisation", "Parking multiple"],
                "construit_en": 2018,
                "est_featured": False,
                "image_seed": "villa-zig-10",
            },
            {
                "titre": "Appartement standing - Mermoz",
                "description": "Résidence standing avec ascenseur, interphone et parking souterrain. Appartement lumineux avec dressing.",
                "prix": 32_000_000,
                "type_bien": "appartement",
                "loc_key": "Dakar_Mermoz",
                "surface": 120,
                "chambres": 2,
                "salles_de_bain": 2,
                "status": "disponible",
                "equipements": ["Ascenseur", "Parking", "Interphone", "Dressing", "Climatisation"],
                "construit_en": 2021,
                "est_featured": False,
                "image_seed": "appart-mermoz-11",
            },
            {
                "titre": "Maison R+1 familiale - Thiès",
                "description": "Maison sur 2 niveaux avec cour intérieure. Idéale pour grande famille. Proche écoles et marché central.",
                "prix": 22_000_000,
                "type_bien": "villa",
                "loc_key": "Thiès_Kayar",
                "surface": 250,
                "chambres": 5,
                "salles_de_bain": 3,
                "status": "disponible",
                "equipements": ["Cour intérieure", "Parking", "Gardien"],
                "construit_en": 2017,
                "est_featured": False,
                "image_seed": "maison-thies-12",
            },
        ]

        # ─── 4. Créer les biens ───
        created_count = 0
        for data in biens_data:
            loc = localisations[data["loc_key"]]
            bien, created = Bien.objects.get_or_create(
                titre=data["titre"],
                defaults={
                    "description": data["description"],
                    "prix": data["prix"],
                    "type_bien": data["type_bien"],
                    "localisation": loc,
                    "surface": data["surface"],
                    "chambres": data["chambres"],
                    "salles_de_bain": data["salles_de_bain"],
                    "status": data["status"],
                    "equipements": data["equipements"],
                    "proprietaire": proprio,
                    "agent": agent,
                    "construit_en": data["construit_en"],
                    "est_featured": data["est_featured"],
                },
            )

            if created:
                created_count += 1
                # ─── 5. Télécharger / générer les images ───
                self._attach_images(bien, data["image_seed"])
                self.stdout.write(self.style.SUCCESS(f"  🏠 {bien.titre}"))

        self.stdout.write(self.style.SUCCESS(f"\n✅ {created_count} biens créés avec succès !"))
        self.stdout.write(self.style.NOTICE("\n🔑 Identifiants de démo :"))
        self.stdout.write(self.style.NOTICE("   Propriétaire : demo_proprio / demo1234"))
        self.stdout.write(self.style.NOTICE("   Agent        : demo_agent / demo1234"))

    def _attach_images(self, bien, seed):
        """Télécharge une image réelle depuis Picsum ou génère une image de fallback."""
        # Essayer de télécharger une image réaliste
        urls = [
            f"https://picsum.photos/seed/{seed}/800/600.jpg",
            f"https://picsum.photos/seed/{seed}_2/800/600.jpg",
            f"https://picsum.photos/seed/{seed}_3/400/300.jpg",
        ]

        for idx, url in enumerate(urls):
            try:
                response = requests.get(url, timeout=10)
                response.raise_for_status()

                img = Image.open(BytesIO(response.content))
                img = img.convert("RGB")

                # Sauvegarder temporairement
                buffer = BytesIO()
                img.save(buffer, format="JPEG", quality=85)
                buffer.seek(0)

                filename = f"{seed}_{idx}.jpg"
                image_bien = ImageBien(
                    bien=bien,
                    is_principale=(idx == 0),
                    ordre=idx,
                )
                image_bien.image.save(filename, File(buffer), save=True)
                image_bien.save()

            except Exception as e:
                # Fallback : générer une image colorée avec Pillow
                self.stdout.write(self.style.WARNING(f"   ⚠️ Fallback image pour {seed}: {str(e)[:50]}"))
                self._generate_fallback_image(bien, seed, idx, idx == 0)

    def _generate_fallback_image(self, bien, seed, ordre, is_principale):
        """Génère une image de fallback colorée."""
        colors = {
            "villa": (79, 70, 229),      # Indigo
            "appartement": (16, 185, 129), # Emerald
            "terrain": (245, 158, 11),     # Amber
            "bureau": (99, 102, 241),      # Indigo clair
        }
        base_color = colors.get(bien.type_bien, (100, 116, 139))

        img = Image.new("RGB", (800, 600), base_color)
        draw = ImageDraw.Draw(img)

        # Dessiner un toit stylisé
        draw.polygon([(400, 150), (200, 350), (600, 350)], fill=(255, 255, 255, 30))
        draw.rectangle([250, 350, 550, 500], fill=(255, 255, 255, 20))
        draw.rectangle([370, 400, 430, 500], fill=(255, 255, 255, 40))

        # Texte
        try:
            font = ImageFont.truetype("arial.ttf", 32)
        except:
            font = ImageFont.load_default()

        text = f"Wuro Am\n{bien.type_bien.upper()}"
        draw.text((400, 520), text, fill=(255, 255, 255), font=font, anchor="mm")

        buffer = BytesIO()
        img.save(buffer, format="JPEG", quality=90)
        buffer.seek(0)

        filename = f"fallback_{seed}_{ordre}.jpg"
        image_bien = ImageBien(
            bien=bien,
            is_principale=is_principale,
            ordre=ordre,
        )
        image_bien.image.save(filename, File(buffer), save=True)
        image_bien.save()