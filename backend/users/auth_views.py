# users/auth_views.py
from django.conf import settings
from rest_framework import status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .serializers import CustomTokenObtainPairSerializer   # ⬅️ AJOUT 1
from .throttles import AuthRateThrottle                    # ⬅️ AJOUT 2

REFRESH_COOKIE = "refresh_token"


def _cookie_kwargs():
    return dict(
        key=REFRESH_COOKIE,
        httponly=True,
        secure=not settings.DEBUG,   # ⬅️ AJOUT 3 : dev http://localhost OK ; prod forcé True
        samesite="Lax",
        domain=getattr(settings, "AUTH_COOKIE_DOMAIN", None),
        path="/",
        max_age=int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds()),
    )


def pose_refresh_cookie(response, refresh: str) -> None:
    """Posé par Login ET Register — une seule source de vérité."""
    response.set_cookie(value=refresh, **_cookie_kwargs())


class LoginView(TokenObtainPairView):
    """Retourne { access, user } ; le refresh part en cookie HttpOnly."""
    serializer_class = CustomTokenObtainPairSerializer   # ⬅️ SANS ÇA : data['user'] disparaît !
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
        if REFRESH_COOKIE in request.COOKIES:
            data = request.data.dict() if hasattr(request.data, "dict") else dict(request.data)
            data.setdefault("refresh", request.COOKIES[REFRESH_COOKIE])
            request._full_data = data   # (astuce standard : SimpleJWT lit request.data)
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            new_refresh = response.data.pop("refresh", None)   # rotation → re-pose le cookie
            if new_refresh:
                pose_refresh_cookie(response, new_refresh)
        return response


class LogoutView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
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