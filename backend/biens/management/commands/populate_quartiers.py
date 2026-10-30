# backend/biens/management/commands/populate_quartiers.py
from django.core.management.base import BaseCommand
from biens.models import QuartierGuide
from biens.services import geocoder_localisation

class Command(BaseCommand):
    help = "Peuple la base avec les guides de quartiers — couverture nationale (14 régions)"

    def handle(self, *args, **options):
        quartiers_initiaux = [
            # ═══════════ DAKAR (19) ═══════════
            {"nom": "Almadies", "slug": "almadies", "ville": "Dakar", "securite": 4, "prix_moyen_m2": 1500000,
             "description": "Quartier le plus huppé de la capitale : bord de mer, restaurants, ambassades et marina.",
             "ecoles": "École française Jacques Prévert, lycées internationaux", "transport": "Bus 17, taxis, 25 min de l'AIBD"},
            {"nom": "Ngor", "slug": "ngor", "ville": "Dakar", "securite": 4, "prix_moyen_m2": 1100000,
             "description": "Ancien village lébou paisible au bord de l'océan, ambiance insulaire très prisée des expatriés.",
             "ecoles": "Écoles de Ngor, collèges privés", "transport": "Bus 17, taxis, route de Ngor"},
            {"nom": "Yène", "slug": "yene", "ville": "Dakar", "securite": 4, "prix_moyen_m2": 700000,
             "description": "Quartier résidentiel émergent entre Yoff et Ngor : résidences récentes, calme, proche mer.",
             "ecoles": "Écoles privées récentes", "transport": "Taxis, bus, route de Ngor"},
            {"nom": "Yoff", "slug": "yoff", "ville": "Dakar", "securite": 3, "prix_moyen_m2": 500000,
             "description": "Village de pêcheurs devenu quartier dynamique, à 10 min de l'ancien aéroport Léopold Sédar Senghor.",
             "ecoles": "Écoles Yoff Layène, CEM", "transport": "Bus 6, 30, taxis"},
            {"nom": "Cambérène", "slug": "camberene", "ville": "Dakar", "securite": 3, "prix_moyen_m2": 450000,
             "description": "Littoral populaire en plein essor résidentiel, entre Yoff et Malika, prix encore accessibles.",
             "ecoles": "Écoles publiques, CEM Cambérène", "transport": "Bus 1, taxis"},
            {"nom": "Ouakam", "slug": "ouakam", "ville": "Dakar", "securite": 3, "prix_moyen_m2": 650000,
             "description": "Quartier central entre mer et VDN, célèbre pour la mosquée de la Divinité et son marché animé.",
             "ecoles": "Écoles Ouakam, CEM", "transport": "Bus 6, 30, 119"},
            {"nom": "Mermoz", "slug": "mermoz", "ville": "Dakar", "securite": 4, "prix_moyen_m2": 800000,
             "description": "Quartier résidentiel familial proche de la mer et des universités, calme et arboré.",
             "ecoles": "Lycée Jean Mermoz, UCAD", "transport": "Bus Dakar Dem Dikk, VDN, taxis"},
            {"nom": "Sacré-Cœur", "slug": "sacre-coeur", "ville": "Dakar", "securite": 4, "prix_moyen_m2": 850000,
             "description": "Cœur résidentiel central très recherché pour son calme et sa proximité immédiate du centre-ville.",
             "ecoles": "École Sacré-Cœur, instituts supérieurs", "transport": "Corniche, VDN, transports en commun"},
            {"nom": "Amitié 1", "slug": "amitie-1", "ville": "Dakar", "securite": 4, "prix_moyen_m2": 700000,
             "description": "Grands logements et espaces verts, quartier familial au trafic apaisé, proche VDN.",
             "ecoles": "Établissements scolaires privés", "transport": "VDN, bus, taxis"},
            {"nom": "Point E", "slug": "point-e", "ville": "Dakar", "securite": 4, "prix_moyen_m2": 850000,
             "description": "Quartier intellectuel et médical : universités, cliniques, cafés et résidences anciennes.",
             "ecoles": "UCAD, ENSUP, cliniques", "transport": "Taxis, bus, proche centre"},
            {"nom": "Fann", "slug": "fann", "ville": "Dakar", "securite": 4, "prix_moyen_m2": 950000,
             "description": "Zone diplomatique entre corniche et université : ambassades, faculté de médecine, résidences haut de gamme.",
             "ecoles": "Faculté de Médecine UCAD, ENA", "transport": "Corniche Ouest, taxis"},
            {"nom": "Liberté", "slug": "liberte", "ville": "Dakar", "securite": 3, "prix_moyen_m2": 550000,
             "description": "Ensemble Sicap Liberté 1 à 6 : quartier vivant, commerces de proximité, bonne desserte.",
             "ecoles": "Écoles Sicap, CEM", "transport": "Bus 7, 119, taxis"},
            {"nom": "Grand Yoff", "slug": "grand-yoff", "ville": "Dakar", "securite": 3, "prix_moyen_m2": 450000,
             "description": "Quartier populaire dense et commerçant, surnommé « Petit Paris » pour son animation.",
             "ecoles": "CEM Grand Yoff, écoles publiques", "transport": "Bus 7, 26, taxis"},
            {"nom": "Médina", "slug": "medina", "ville": "Dakar", "securite": 3, "prix_moyen_m2": 550000,
             "description": "Quartier historique au pied du Plateau : marchés Sandaga et Kermel, architecture ancienne authentique.",
             "ecoles": "Lycée Blaise Diagne, écoles franco-arabes", "transport": "Bus multiples, proche gare"},
            {"nom": "Plateau", "slug": "plateau", "ville": "Dakar", "securite": 3, "prix_moyen_m2": 1100000,
             "description": "Centre administratif et d'affaires : ministères, banques, chambre de commerce, place de l'Indépendance.",
             "ecoles": "Lycée Blaise Diagne, ESP", "transport": "Gare routière, bus, taxis"},
            {"nom": "Fass-Colobane", "slug": "fass-colobane", "ville": "Dakar", "securite": 2, "prix_moyen_m2": 400000,
             "description": "Triangle populaire et animé entre Médina et Grand Yoff, fort potentiel de rénovation.",
             "ecoles": "Écoles primaires et secondaires", "transport": "Marché Colobane, nombreux transports"},
            {"nom": "Parcelles Assainies", "slug": "parcelles-assainies", "ville": "Dakar", "securite": 3, "prix_moyen_m2": 350000,
             "description": "Grand ensemble planifié (unités 1 à 22) : logement abordable, commerce de rue dynamique.",
             "ecoles": "Écoles des unités, CEM", "transport": "Bus 22, 45, 119"},
            {"nom": "Hann", "slug": "hann", "ville": "Dakar", "securite": 2, "prix_moyen_m2": 400000,
             "description": "Entre port et mer : zone portuaire, village de pêcheurs et résidences en bord de baie.",
             "ecoles": "Écoles de Hann", "transport": "Bus 12, proche centre"},
            {"nom": "Keur Massar", "slug": "keur-massar", "ville": "Keur Massar", "securite": 2, "prix_moyen_m2": 250000,
             "description": "Commune en hyper-croissance à l'est de la capitale : logement très abordable, forte densité.",
             "ecoles": "Écoles publiques récentes", "transport": "Bus 49, 50, axe Keur Massar"},
            # ═══════════ PIKINE (4) ═══════════
            {"nom": "Pikine", "slug": "pikine", "ville": "Pikine", "securite": 2, "prix_moyen_m2": 250000,
             "description": "Commune la plus peuplée du pays : marché Talibou Dabo, quartiers Est et Ouest très animés.",
             "ecoles": "CEM et lycées de Pikine", "transport": "Bus 54, 55, taxis"},
            {"nom": "Thiaroye", "slug": "thiaroye", "ville": "Pikine", "securite": 2, "prix_moyen_m2": 200000,
             "description": "Façade maritime industrielle : gare TER, zones d'activité et quartiers populaires.",
             "ecoles": "Écoles de Thiaroye", "transport": "TER gare Thiaroye, bus 53"},
            {"nom": "Yeumbeul", "slug": "yeumbeul", "ville": "Pikine", "securite": 2, "prix_moyen_m2": 200000,
             "description": "Quartier populaire en extension rapide vers le lac Rose, commerces de rue.",
             "ecoles": "Écoles Yeumbeul Sud/Nord", "transport": "Bus 52, taxis"},
            {"nom": "Malika", "slug": "malika", "ville": "Pikine", "securite": 3, "prix_moyen_m2": 250000,
             "description": "Commune côtière tranquille au nord de Pikine : plages sauvages et résidences récentes.",
             "ecoles": "Écoles de Malika", "transport": "Bus 50, taxis"},
            # ═══════════ GUÉDIAWAYE (1) ═══════════
            {"nom": "Golf Sud", "slug": "golf-sud", "ville": "Guédiawaye", "securite": 3, "prix_moyen_m2": 350000,
             "description": "Quartier calme de banlieue en plein développement résidentiel, proche du golf de Dakar.",
             "ecoles": "Écoles primaires et secondaires", "transport": "Bus, taxis"},
            # ═══════════ RUFISQUE (3) ═══════════
            {"nom": "Diamniadio", "slug": "diamniadio", "ville": "Diamniadio", "securite": 3, "prix_moyen_m2": 400000,
             "description": "Ville nouvelle stratégique : pôle urbain, TER, autoroute à péage et aéroport AIBD voisins.",
             "ecoles": "Université de Diamniadio", "transport": "TER, autoroute, AIBD à 10 min"},
            {"nom": "Rufisque", "slug": "rufisque", "ville": "Rufisque", "securite": 2, "prix_moyen_m2": 200000,
             "description": "Ancienne ville coloniale au riche passé portuaire : centre historique et industrie cimentière.",
             "ecoles": "CEM et lycées de Rufisque", "transport": "TER gare Rufisque, bus"},
            {"nom": "Popenguine", "slug": "popenguine", "ville": "Rufisque", "securite": 3, "prix_moyen_m2": 450000,
             "description": "Village balnéaire aux falaises ocre : basilique, réserve naturelle, ambiance préservée.",
             "ecoles": "Écoles de Popenguine", "transport": "Voiture, bus, 40 min de l'AIBD"},
            # ═══════════ THIÈS (2) ═══════════
            {"nom": "Thiès Centre", "slug": "thies-centre", "ville": "Thiès", "securite": 3, "prix_moyen_m2": 250000,
             "description": "Cœur de la deuxième ville du pays : gare historique, marchés, à 60 km de Dakar.",
             "ecoles": "Lycée Malick Sy, UIT", "transport": "Train Dakar-Thiès, cars Ndiaga Ndiaye"},
            {"nom": "Kayar", "slug": "kayar", "ville": "Thiès", "securite": 3, "prix_moyen_m2": 180000,
             "description": "Grand port de pêche au nord de la presqu'île du Cap-Vert, villas de bord de mer.",
             "ecoles": "Écoles de Kayar", "transport": "Bus Dakar-Kayar, taxis"},
            # ═══════════ MBOUR (4) ═══════════
            {"nom": "Saly", "slug": "saly", "ville": "Mbour", "securite": 3, "prix_moyen_m2": 600000,
             "description": "Première station balnéaire d'Afrique de l'Ouest : hôtels, restaurants, plage et golf.",
             "ecoles": "Écoles internationales de Saly", "transport": "AIBD à 30 min, autoroute à péage"},
            {"nom": "Nianing", "slug": "nianing", "ville": "Mbour", "securite": 3, "prix_moyen_m2": 400000,
             "description": "Village balnéaire paisible entre Saly et Joal : résidences secondaires et hôtels boutique.",
             "ecoles": "Écoles de Nianing", "transport": "Voiture, AIBD à 25 min"},
            {"nom": "La Somone", "slug": "somone", "ville": "Mbour", "securite": 3, "prix_moyen_m2": 450000,
             "description": "Bord de lagune protégée : oiseaux, lodges et villas dans un cadre naturel exceptionnel.",
             "ecoles": "Écoles de la Somone", "transport": "Voiture, AIBD à 20 min"},
            {"nom": "Joal-Fadiouth", "slug": "joal-fadiouth", "ville": "Mbour", "securite": 3, "prix_moyen_m2": 250000,
             "description": "Ville natale de Senghor : île aux coquillages unique au monde, patrimoine et pêche.",
             "ecoles": "Musée Senghor, écoles locales", "transport": "Voiture, bus Mbour-Joal"},
            # ═══════════ SAINT-LOUIS (2) ═══════════
            {"nom": "Sor", "slug": "sor", "ville": "Saint-Louis", "securite": 3, "prix_moyen_m2": 300000,
             "description": "Rive continentale animée : marché Sor, pont Faidherbe à pied, commerces et université.",
             "ecoles": "UGB à 10 min, lycée Charles De Gaulle", "transport": "Bus, taxis, gare routière"},
            {"nom": "Île de Saint-Louis", "slug": "ile-de-saint-louis", "ville": "Saint-Louis", "securite": 3, "prix_moyen_m2": 350000,
             "description": "Perle classée UNESCO : architecture du XVIIIe, quartier Guet Ndar, festivals jazz et photo.",
             "ecoles": "Lycée Charles De Gaulle, écoles", "transport": "Ponts, taxis, 3h de l'AIBD"},
            # ═══════════ ZIGUINCHOR (2) ═══════════
            {"nom": "Ziguinchor", "slug": "ziguinchor", "ville": "Ziguinchor", "securite": 3, "prix_moyen_m2": 150000,
             "description": "Capitale de la Casamance : quartiers Boucotte et Escale, ambiance créole, fleuve Casamance.",
             "ecoles": "Lycée Djignabo, UFR de Ziguinchor", "transport": "Aéroport ZIG, bus nationaux"},
            {"nom": "Cap Skirring", "slug": "cap-skirring", "ville": "Oussouye", "securite": 3, "prix_moyen_m2": 350000,
             "description": "Station balnéaire de Basse-Casamance : plages de sable blanc, aéroport, resorts et villas.",
             "ecoles": "Écoles de Cap Skirring", "transport": "Aéroport CSK, 4x4"},
            # ═══════════ DIOURBEL (1) ═══════════
            {"nom": "Touba", "slug": "touba", "ville": "Touba", "securite": 2, "prix_moyen_m2": 150000,
             "description": "Ville sainte du mouridisme : grande mosquée, marché central, immobilier en hyper-croissance.",
             "ecoles": "Darou Khoudoss, écoles coraniques", "transport": "Gare de Touba, cars nationaux"},
            # ═══════════ KAOLACK (1) ═══════════
            {"nom": "Kaolack", "slug": "kaolack", "ville": "Kaolack", "securite": 2, "prix_moyen_m2": 120000,
             "description": "Capitale de l'arachide et du sel : quartiers Léona et Médina Baye, porte du delta du Saloum.",
             "ecoles": "Lycée Valdiodio Ndiaye", "transport": "Gare routière, route nationale 1"},
            # ═══════════ AUTRES RÉGIONS (6) ═══════════
            {"nom": "Kolda", "slug": "kolda", "ville": "Kolda", "securite": 3, "prix_moyen_m2": 100000,
             "description": "Capitale de la Haute-Casamance, ville verdoyante au potentiel agricole et universitaire.",
             "ecoles": "Lycée Alpha Molo Baldé", "transport": "Aéroport de Kolda, route nationale 6"},
            {"nom": "Tambacounda", "slug": "tambacounda", "ville": "Tambacounda", "securite": 3, "prix_moyen_m2": 90000,
             "description": "Porte du Sénégal oriental : parc national voisin, grandes demeures et grand froid légendaire.",
             "ecoles": "Lycée Mame Cheikh Mbaye", "transport": "Gare ferroviaire, route nationale 7"},
            {"nom": "Louga", "slug": "louga", "ville": "Louga", "securite": 3, "prix_moyen_m2": 100000,
             "description": "Entre Dakar et Saint-Louis : ville commerçante de l'élevage et de l'arachide.",
             "ecoles": "Lycée Malick Sall", "transport": "Route nationale 2, cars"},
            {"nom": "Fatick", "slug": "fatick", "ville": "Fatick", "securite": 3, "prix_moyen_m2": 100000,
             "description": "Porte du delta du Saloum : culture sérère, criées et bacs vers Foundiougne.",
             "ecoles": "Lycée de Fatick", "transport": "Route nationale 5, bacs du Saloum"},
            {"nom": "Matam", "slug": "matam", "ville": "Matam", "securite": 3, "prix_moyen_m2": 80000,
             "description": "Sur les rives du fleuve Sénégal : échanges avec la Mauritanie, caractère sahélien affirmé.",
             "ecoles": "Lycée de Matam", "transport": "Route nationale 2, pont de Matam"},
            {"nom": "Kédougou", "slug": "kedougou", "ville": "Kédougou", "securite": 3, "prix_moyen_m2": 80000,
             "description": "Sud-est minier et touristique : chutes d'eau, collines et parc Niokolo-Koba.",
             "ecoles": "Lycée de Kédougou", "transport": "Route nationale 7, aéroport"},
        ]

        created_count = 0
        updated_count = 0

        for q_data in quartiers_initiaux:
            obj, created = QuartierGuide.objects.get_or_create(
                slug=q_data["slug"],
                defaults=q_data,
            )
            if created:
                created_count += 1
                self.stdout.write(self.style.SUCCESS(f"✅ Créé : {q_data['nom']} ({q_data['ville']})"))
            else:
                updated = False
                for key, value in q_data.items():
                    if getattr(obj, key) != value:
                        setattr(obj, key, value)
                        updated = True
                if updated:
                    obj.save()
                    updated_count += 1
                    self.stdout.write(self.style.WARNING(f"🔄 Mis à jour : {q_data['nom']}"))
                else:
                    self.stdout.write(f"⏭️ Déjà existant : {q_data['nom']}")
        # ─── Géocodage des guides sans coordonnées (remplit les distances mer / AIBD) ───

        sans_coords = QuartierGuide.objects.filter(latitude__isnull=True)
        self.stdout.write(f"🌍 Géocodage de {sans_coords.count()} guide(s) sans coordonnées…")
        for guide in sans_coords:
            coords = geocoder_localisation(guide.ville, guide.nom)
            if coords:
                QuartierGuide.objects.filter(pk=guide.pk).update(
                    latitude=coords[0], longitude=coords[1],
                )
                self.stdout.write(self.style.SUCCESS(f"   📍 {guide.nom} → {coords[0]}, {coords[1]}"))
            else:
                self.stdout.write(self.style.WARNING(
                    f"   ⚠️ {guide.nom} → introuvable (distances resteront 'Non renseigné')"
                ))
        self.stdout.write(self.style.SUCCESS(
            f"\n✅ {created_count} quartiers créés, {updated_count} mis à jour sur {len(quartiers_initiaux)} total."
        ))