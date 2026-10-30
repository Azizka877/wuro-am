# biens/services.py
import time
import requests
from django.core.cache import cache

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
HEADERS = {"User-Agent": "WuroAm/1.0 (contact@wuroam.com)", "Accept-Language": "fr"}
CACHE_TTL = 60 * 60 * 24 * 30  # 30 jours
NOMINATIM_TIMEOUT = 3          # pire cas total ~7s au lieu de ~11s

_dernier_appel_nominatim = 0.0  # throttle 1 req/s DANS _via_nominatim : pas de sleep inutile si cache/guide suffisent


def _via_quartier_guide(ville: str, quartier: str):
    """Source 1 : tes QuartierGuide déjà saisis → zéro appel API, données curatées."""
    if not quartier:
        return None
    from .models import QuartierGuide
    guide = QuartierGuide.objects.filter(ville__iexact=ville, nom__iexact=quartier).first()
    if guide and guide.latitude and guide.longitude:
        return (guide.latitude, guide.longitude)
    return None


def _via_nominatim(query: str):
    """Source 2/3 : Nominatim. JAMAIS d'exception qui remonte : si Nominatim est
    down, rate-limité ou renvoie du HTML, on retourne None — le géocodage ne doit
    jamais faire planter la création d'un bien."""
    global _dernier_appel_nominatim
    try:
        attente = 1.1 - (time.monotonic() - _dernier_appel_nominatim)
        if attente > 0:
            time.sleep(attente)
        resp = requests.get(
            NOMINATIM_URL,
            params={"q": query, "format": "jsonv2", "limit": 1, "countrycodes": "sn"},
            headers=HEADERS, timeout=NOMINATIM_TIMEOUT,
        )
        _dernier_appel_nominatim = time.monotonic()
        if resp.status_code != 200:
            return None
        data = resp.json()
        if data:
            return (float(data[0]["lat"]), float(data[0]["lon"]))
    except (requests.RequestException, ValueError, KeyError, TypeError):
        return None
    return None


def geocoder_localisation(ville: str, quartier: str = ""):
    """Cascade : cache → QuartierGuide → Nominatim (quartier, puis ville).
    Aucune exception ne sort de cette fonction."""
    ville, quartier = (ville or "").strip(), (quartier or "").strip()
    if not ville:
        return None

    # Clé bornée : l'entrée utilisateur ne doit pas pouvoir polluer le cache
    cle = f"geocode:{ville[:60].lower()}:{quartier[:60].lower()}"
    try:
        coords = cache.get(cle)
    except Exception:
        coords = None
    if coords:
        return tuple(coords)

    coords = _via_quartier_guide(ville, quartier)
    if coords is None and quartier:
        coords = _via_nominatim(f"{quartier}, {ville}, Sénégal")  # throttle géré dedans
    if coords is None:
        coords = _via_nominatim(f"{ville}, Sénégal")

    if coords:
        try:
            cache.set(cle, list(coords), CACHE_TTL)
        except Exception:
            pass
    return coords