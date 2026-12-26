import re
from urllib.parse import urlparse

from django.conf import settings
from rest_framework import status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .serializers import CustomTokenObtainPairSerializer
from .throttles import AuthRateThrottle

REFRESH_COOKIE = "refresh_token"


def _cookie_kwargs() -> dict:
    """Un seul endroit qui décide des attributs du cookie."""
    secure = not settings.DEBUG
    return dict(
        httponly=True,
        secure=secure,
        # dev  : localhost:3000 -> localhost:8000 = same-site, Lax suffit
        # prod : xxx.vercel.app -> xxx.onrender.com = cross-site, il faut None+Secure
        samesite="None" if secure else "Lax",
        domain=getattr(settings, "AUTH_COOKIE_DOMAIN", None) or None,
        path="/",
        max_age=int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds()),
    )


def pose_refresh_cookie(response, refresh: str) -> None:
    """Posé par Login ET Register — une seule source de vérité."""
    response.set_cookie(REFRESH_COOKIE, refresh, **_cookie_kwargs())


def origine_autorisee(request) -> bool:
    """V-01/SEC-01 (audit 2026-12) : vérification d'origine pour les routes qui
    consomment le cookie de refresh (refresh, logout).

    Le cookie est SameSite=None (front et API sur des sites distincts) : sans ce
    contrôle, toute origine approuvée par CORS pourrait déclencher un refresh et
    lire le jeton d'accès. En complément de la liste blanche CORS strictement
    exacte, on refuse ici toute requête dont l'en-tête Origin/Referer ne
    correspond ni à ALLOWED_HOSTS, ni à CORS_ALLOWED_ORIGINS, ni aux regex CORS
    actives. Absence d'en-tête (client non navigateur) = autorisé.
    """
    origine = request.headers.get("Origin") or request.headers.get("Referer")
    if not origine:
        return True
    try:
        hote = urlparse(origine).netloc.lower()
    except ValueError:
        return False
    if not hote:
        return True

    hosts = {h.strip().lower() for h in settings.ALLOWED_HOSTS}
    if "*" in hosts:
        return True
    for o in getattr(settings, "CORS_ALLOWED_ORIGINS", []):
        hosts.add(urlparse(o).netloc.lower())
    hosts.discard("")
    if hote in hosts:
        return True
    for motif in getattr(settings, "CORS_ALLOWED_ORIGIN_REGEXES", []):
        if re.match(motif, origine):
            return True
    return False


class LoginView(TokenObtainPairView):
    """Retourne { access, user } ; le refresh part en cookie HttpOnly."""
    serializer_class = CustomTokenObtainPairSerializer   # sans ça, data['user'] disparaît
    throttle_classes = [AuthRateThrottle]

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200 and "refresh" in response.data:
            refresh = response.data.pop("refresh")
            pose_refresh_cookie(response, refresh)
        return response


class RefreshView(TokenRefreshView):
    """Le client n'envoie RIEN : le refresh vient du cookie."""
    throttle_classes = [AuthRateThrottle]

    def post(self, request, *args, **kwargs):
        if not origine_autorisee(request):
            return Response({"detail": "Origine non autorisée."}, status=status.HTTP_403_FORBIDDEN)
        if REFRESH_COOKIE in request.COOKIES:
            data = request.data.dict() if hasattr(request.data, "dict") else dict(request.data)
            data.setdefault("refresh", request.COOKIES[REFRESH_COOKIE])
            request._full_data = data
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            new_refresh = response.data.pop("refresh", None)   # rotation -> re-pose le cookie
            if new_refresh:
                pose_refresh_cookie(response, new_refresh)
        return response


class LogoutView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        if not origine_autorisee(request):
            return Response({"detail": "Origine non autorisée."}, status=status.HTTP_403_FORBIDDEN)
        raw = request.COOKIES.get(REFRESH_COOKIE)
        if raw:
            try:
                RefreshToken(raw).blacklist()
            except TokenError:
                pass
        response = Response(status=status.HTTP_204_NO_CONTENT)
        response.delete_cookie(
            REFRESH_COOKIE, path="/",
            domain=getattr(settings, "AUTH_COOKIE_DOMAIN", None),
        )
        return response