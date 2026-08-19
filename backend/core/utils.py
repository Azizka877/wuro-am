import math

# Points de référence fixes (GPS approximatifs)
AEROPORT_AIBD = {"lat": 14.6692, "lon": -17.0691} # Aéroport Blaise Diagne
# Point de référence pour la mer à Dakar (Corniche Ouest)
MER_DAKAR = {"lat": 14.6900, "lon": -17.4420} 
MER_THIES = {"lat": 14.7833, "lon": -16.9533} # Point le plus proche de la mer pour Thiès
MER_MBOUR = {"lat": 14.4167, "lon": -16.9583}

def get_sea_reference(ville: str):
    """Retourne les coordonnées de la mer les plus proches selon la ville"""
    ville_lower = ville.lower()
    if "dakar" in ville_lower or "almadies" in ville_lower: return MER_DAKAR
    if "thiès" in ville_lower or "thies" in ville_lower: return MER_THIES
    if "mbour" in ville_lower or "saly" in ville_lower: return MER_MBOUR
    return MER_DAKAR # Par défaut

def calculer_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calcule la distance en kilomètres entre deux points GPS (Formule de Haversine)"""
    R = 6371.0 # Rayon de la Terre en km
    
    lat1_rad, lon1_rad = math.radians(lat1), math.radians(lon1)
    lat2_rad, lon2_rad = math.radians(lat2), math.radians(lon2)
    
    dlon = lon2_rad - lon1_rad
    dlat = lat2_rad - lat1_rad
    
    a = math.sin(dlat / 2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    
    return round(R * c, 1)