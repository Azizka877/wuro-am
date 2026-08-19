# backend/biens/management/commands/populate_quartiers.py

from django.core.management.base import BaseCommand
from biens.models import QuartierGuide

class Command(BaseCommand):
    help = "Peuple la base de données avec les quartiers initiaux"

    def handle(self, *args, **options):
        quartiers_initiaux = [
            {
                "nom": "Almadies",
                "slug": "almadies",
                "ville": "Dakar",
                "description": "Quartier chic de Dakar, très prisé des expatriés et des familles aisées. Bord de mer, nombreux restaurants et commerces.",
                "securite": 4,
                "ecoles": "École Française de Dakar, Cours Sainte-Marie de Hann",
                "transport": "Bus, Taxis, proximité de l'aéroport",
                "prix_moyen_m2": 1500000,
            },
            {
                "nom": "Mermoz",
                "slug": "mermoz",
                "ville": "Dakar",
                "description": "Quartier résidentiel bien situé, à proximité de la mer et des universités. Calme et familial.",
                "securite": 4,
                "ecoles": "Lycée Jean Mermoz, École Aline Sitoé Diatta, UCAD",
                "transport": "Bus Dakar Dem Dikk, Taxis, accès rapide à la VDN",
                "prix_moyen_m2": 850000,
            },
            {
                "nom": "Plateau",
                "slug": "plateau",
                "ville": "Dakar",
                "description": "Centre-ville historique, administratif et commercial de Dakar.",
                "securite": 3,
                "ecoles": "Université Cheikh Anta Diop (UCAD), École Supérieure Polytechnique",
                "transport": "Gare routière, nombreux bus, taxis",
                "prix_moyen_m2": 1200000,
            },
            {
                "nom": "Sacré-Cœur",
                "slug": "sacre-coeur",
                "ville": "Dakar",
                "description": "Quartier résidentiel central, très recherché pour son calme et sa proximité avec le centre-ville.",
                "securite": 4,
                "ecoles": "École Sacré-Cœur, plusieurs instituts supérieurs",
                "transport": "Accès facile aux principaux axes, transports en commun",
                "prix_moyen_m2": 800000,
            },
            {
                "nom": "Diamniadio",
                "slug": "diamniadio",
                "ville": "Dakar",
                "description": "Ville nouvelle en plein essor, pôle d'attraction économique et résidentiel.",
                "securite": 3,
                "ecoles": "Université de Diamniadio, écoles nouvelles",
                "transport": "TER (Train Express Régional), autoroute à péage",
                "prix_moyen_m2": 350000,
            },
            {
                "nom": "Fann",
                "slug": "fann",
                "ville": "Dakar",
                "description": "Quartier résidentiel et diplomatique, abritant l'ambassade des États-Unis et la Faculté de Médecine.",
                "securite": 4,
                "ecoles": "Faculté de Médecine, École Nationale d'Administration",
                "transport": "Bus, Taxis",
                "prix_moyen_m2": 900000,
            },
            {
                "nom": "Golf Sud",
                "slug": "golf-sud",
                "ville": "Dakar",
                "description": "Quartier calme de la banlieue de Dakar, en plein développement résidentiel.",
                "securite": 3,
                "ecoles": "Écoles primaires et secondaires",
                "transport": "Bus, Taxis",
                "prix_moyen_m2": 400000,
            },
            {
                "nom": "Amitié 1",
                "slug": "amitie-1",
                "ville": "Dakar",
                "description": "Quartier résidentiel connu pour ses grands logements et ses espaces verts.",
                "securite": 4,
                "ecoles": "Plusieurs établissements scolaires",
                "transport": "Bus, Taxis, accès à la VDN",
                "prix_moyen_m2": 750000,
            },
            {
                "nom": "Colobane",
                "slug": "colobane",
                "ville": "Dakar",
                "description": "Quartier populaire et animé, proche du centre-ville.",
                "securite": 2,
                "ecoles": "Écoles primaires et secondaires",
                "transport": "Marché Colobane, nombreux transports",
                "prix_moyen_m2": 550000,
            },
            {
                "nom": "Ouakam",
                "slug": "ouakam",
                "ville": "Dakar",
                "description": "Quartier au sud de Dakar, connu pour son patrimoine culturel, ses vieilles bâtisses et son calme.",
                "securite": 3,
                "ecoles": "Écoles publiques",
                "transport": "Bus, Taxis",
                "prix_moyen_m2": 500000,
            },
        ]

        created_count = 0
        updated_count = 0
        
        for q_data in quartiers_initiaux:
            obj, created = QuartierGuide.objects.get_or_create(
                slug=q_data["slug"],
                defaults=q_data
            )
            if created:
                created_count += 1
                self.stdout.write(self.style.SUCCESS(f"✅ Créé : {q_data['nom']}"))
            else:
                # Mettre à jour si des données ont changé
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
        
        self.stdout.write(
            self.style.SUCCESS(
                f"\n✅ {created_count} quartiers créés, {updated_count} mis à jour sur {len(quartiers_initiaux)} total."
            )
        )