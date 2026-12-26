# users/throttles.py
import hashlib

from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle

REFRESH_COOKIE = "refresh_token"


class AuthRateThrottle(AnonRateThrottle):
    """Throttle « auth » (10/min) avec clé renforcée : IP + identifiant visé.

    V-05 (audit 2026-12) : avec un cache partagé (DatabaseCache), le plafond
    s'applique quel que soit le nombre de workers gunicorn. La clé inclut
    l'identifiant soumis (username/email) et, pour /auth/refresh/ et /auth/logout/,
    l'empreinte du cookie : derrière un ingress à IP partagée (istio-envoy), un
    visiteur légitime n'est pas pénalisé par les échecs d'un autre, tandis qu'une
    attaque ciblée sur UN compte reste plafonnée à 10/min. Le filet global
    AnonRateThrottle (120/min par IP) borne les sprays multi-comptes.
    """

    scope = "auth"

    def get_cache_key(self, request, view):
        base = super().get_cache_key(request, view)
        if not base:
            return None

        identifiant = ""
        chemin = request.path.rstrip("/")
        if chemin.endswith("/refresh") or chemin.endswith("/logout"):
            raw = request.COOKIES.get(REFRESH_COOKIE, "")
            if raw:
                identifiant = "cookie:" + hashlib.sha256(raw.encode()).hexdigest()[:32]
        elif request.method == "POST":
            data = getattr(request, "data", None)
            if isinstance(data, dict):
                identifiant = str(data.get("username") or data.get("email") or "")[:150]

        if not identifiant:
            return base
        empreinte = hashlib.sha256(identifiant.encode()).hexdigest()[:16]
        return f"{base}:{empreinte}"


class CreationRateThrottle(ScopedRateThrottle):
    """Throttle des créations métier (biens, avis, messages) — scope « creation ».

    SEC-13 (audit 2026-12) : aucune limitation n'existait sur les écritures
    hors authentification. À brancher via get_throttles() sur les actions create.
    """

    scope = "creation"
