import os
from pathlib import Path
from dotenv import load_dotenv
from datetime import timedelta
from urllib.parse import urlparse, unquote
from django.core.exceptions import ImproperlyConfigured

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent

DEBUG = os.getenv("DEBUG", "False").lower() == "true"

SECRET_KEY = os.getenv("SECRET_KEY")

if not SECRET_KEY:
    raise ImproperlyConfigured("SECRET_KEY est manquante.")
# AUTH_COOKIE_DOMAIN = None if DEBUG else os.getenv('AUTH_COOKIE_DOMAIN', '.wuroam.com')
AUTH_COOKIE_DOMAIN = os.getenv("AUTH_COOKIE_DOMAIN", "") or None

ALLOWED_HOSTS = os.getenv("ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")

CORS_ALLOWED_ORIGINS = os.getenv("CORS_ALLOWED_ORIGINS", "http://localhost:3000").split(",")
CORS_ALLOW_CREDENTIALS = True
CSRF_TRUSTED_ORIGINS = os.getenv("CSRF_TRUSTED_ORIGINS", "http://localhost:3000").split(",")

EMAIL_BACKEND = os.environ.get(
    "EMAIL_BACKEND", "django.core.mail.backends.console.EmailBackend"
)
EMAIL_HOST = os.environ.get("EMAIL_HOST", "smtp.gmail.com")
EMAIL_PORT = int(os.environ.get("EMAIL_PORT", "587"))
EMAIL_HOST_USER = os.environ.get("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = os.environ.get("EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = os.environ.get("EMAIL_USE_TLS", "True") == "True"

DEFAULT_FROM_EMAIL = "Wuro Am <noreply@wuroam.sn>"

FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3000")


INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework_simplejwt.token_blacklist',
    # Third party
    'rest_framework',
    'rest_framework_simplejwt',
    'corsheaders',
    'django_filters',
    
    # Local
    'api',
    'users',
    'biens',
    'conversations',
     'paiements',
     'contact',
     'notifications',
     'dossiers',
     'cloudinary_storage',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    "whitenoise.middleware.WhiteNoiseMiddleware",
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

# ─── CORS : liste blanche stricte ─────────────────────────────────────────────
# V-01 (audit 2026-12) : la regex ^https://wuro-am.*\.vercel\.app$ était
# forgérable — Vercel attribue les sous-domaines au premier arrivé, n'importe qui
# peut créer « wuro-am-attaque.vercel.app » et obtenir une origine approuvée
# alors que CORS_ALLOW_CREDENTIALS=True et que le cookie de refresh est
# SameSite=None → vol de session complet.
# Les origines de production sont listées EXACTEMENT dans CORS_ALLOWED_ORIGINS.
# Les previews Vercel (URL changeante à chaque branche) ne sont autorisées que si
# on pose explicitement CORS_ALLOW_VERCEL_PREVIEWS=1 (dev/CI uniquement — ne JAMAIS
# activer en production).
CORS_ALLOWED_ORIGIN_REGEXES = []
if os.getenv("CORS_ALLOW_VERCEL_PREVIEWS") == "1":
    CORS_ALLOWED_ORIGIN_REGEXES = [r"^https://wuro-am.*\.vercel\.app$"]

# ─── Cache partagé entre workers (V-05) ──────────────────────────────────────
# Sans cache partagé, le throttling DRF compte par worker gunicorn : le plafond
# réel était multiplié par le nombre de workers et jamais atteint (force brute).
# DatabaseCache partage le compteur entre tous les workers. La table
# wuro_cache_table est créée par la migration api.0001 (PostgreSQL) ou par
# « python manage.py createcachetable ». En dev SQLite sans migration utile :
# CACHE_BACKEND=locmem.
if os.getenv("CACHE_BACKEND", "database") == "database":
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.db.DatabaseCache",
            "LOCATION": "wuro_cache_table",
            "KEY_PREFIX": "wuro",
            "OPTIONS": {"MAX_ENTRIES": 20000},
        }
    }
else:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
        }
    }

ROOT_URLCONF = 'monagence.urls'
WSGI_APPLICATION = 'monagence.wsgi.application'


TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]


# ─── NEON POSTGRESQL ───



DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ImproperlyConfigured("DATABASE_URL est manquante.")

tmp = urlparse(DATABASE_URL)

if not all([tmp.hostname, tmp.username, tmp.password, tmp.path]):
    raise ImproperlyConfigured("DATABASE_URL est invalide.")

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": unquote(tmp.path.lstrip("/")),
        "USER": unquote(tmp.username),
        "PASSWORD": unquote(tmp.password),
        "HOST": tmp.hostname,
        "PORT": tmp.port or "5432",
        "OPTIONS": {
            "sslmode": "require",
        },
        "CONN_MAX_AGE": 60,
        "CONN_HEALTH_CHECKS": True,
    }
}


# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
     'OPTIONS': {'min_length': 10}},          # ← au lieu de 8
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# Internationalization
LANGUAGE_CODE = 'fr-fr'
TIME_ZONE = 'Africa/Dakar'
USE_I18N = True
USE_TZ = True

# Static & Media
STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Modèle User personnalisé (indispensable)
AUTH_USER_MODEL = 'users.User'

# DRF
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ],
     "DEFAULT_RENDERER_CLASSES": (
        "rest_framework.renderers.JSONRenderer",
    ),
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticatedOrReadOnly',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 12,
    
    'DEFAULT_FILTER_BACKENDS': [
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter',
        'rest_framework.filters.OrderingFilter',
    ],
    # SEC-13 (audit 2026-12) : limitation globale — seule l'auth et le contact
    # étaient plafonnés, création de biens/avis/messages entièrement libre.
    "DEFAULT_THROTTLE_CLASSES": [
        "rest_framework.throttling.AnonRateThrottle",
        "rest_framework.throttling.UserRateThrottle",
    ],
    "DEFAULT_THROTTLE_RATES": {
        "anon": "120/min",       # filet global par IP (spray multi-comptes)
        "user": "300/min",       # filet global par utilisateur
        "creation": "20/min",    # créations métier (biens, avis, messages)
        "auth": "10/min",
        "refresh": "30/min",
        "contact": "10/hour",
    },
}

# CORS


SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=15),   # court : fenêtre de vol minime
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
    "ROTATE_REFRESH_TOKENS": True,                    # chaque usage invalide l'ancien
    "BLACKLIST_AFTER_ROTATION": True,                 # l'ancien devient inutilisable
    "UPDATE_LAST_LOGIN": True,
}


# Stockage des medias : Cloudinary si activé, disque local sinon (dev)
if os.environ.get("USE_CLOUDINARY") == "1":
    CLOUDINARY_STORAGE = {
        "CLOUD_NAME": os.environ["CLOUDINARY_CLOUD_NAME"],
        "API_KEY": os.environ["CLOUDINARY_API_KEY"],
        "API_SECRET": os.environ["CLOUDINARY_API_SECRET"],
    }
    STORAGES = {
        "default": {
            "BACKEND": (
                "cloudinary_storage.storage.MediaCloudinaryStorage"
                if os.environ.get("USE_CLOUDINARY") == "1"
                else "django.core.files.storage.FileSystemStorage"
            ),
        },
        "staticfiles": {
            "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
        },
    }


# PayDunya Configuration
PAYDUNYA_MASTER_KEY = os.getenv('PAYDUNYA_MASTER_KEY', '')
PAYDUNYA_PRIVATE_KEY = os.getenv('PAYDUNYA_PRIVATE_KEY', '')
PAYDUNYA_TOKEN = os.getenv('PAYDUNYA_TOKEN', '')
PAYDUNYA_DEBUG = os.getenv('PAYDUNYA_DEBUG', 'True') == 'True'
# V-12/SEC-07 (audit 2026-12) : URL codée en dur sur le sandbox — les paiements
# « de production » étaient des factures de test. Défaut = sandbox (choix sûr).
# Avant tout passage en production : PAYDUNYA_BASE_URL=https://app.paydunya.com/api/v1
PAYDUNYA_BASE_URL = os.getenv('PAYDUNYA_BASE_URL', 'https://app.paydunya.com/sandbox-api/v1')