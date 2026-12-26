"""Configuration locale pour la suite de tests d'audit (sans PostgreSQL ni Cloudinary).

Utilisation :
    DJANGO_SETTINGS_MODULE=local_test_settings python manage.py test test_audit -v 2

Hérite de monagence/settings.py puis bascule : SQLite en mémoire, cache LocMem
(déterministe en mono-processus), stockage disque temporaire, emails en mémoire.
"""
import os
import tempfile

# La configuration de base exige SECRET_KEY et DATABASE_URL : on les fournit
# AVANT l'import, uniquement pour franchir les garde-fous de settings.py.
# (On écrase : l'environnement d'exécution peut exposer un DATABASE_URL sans
# rapport avec les tests.)
os.environ["SECRET_KEY"] = "cle-de-test-audit-wuro-am-ni-prod-ni-secrete"
os.environ["DATABASE_URL"] = "postgres://test:test@localhost:5432/test"
os.environ["CACHE_BACKEND"] = "locmem"
os.environ.pop("USE_CLOUDINARY", None)

from monagence.settings import *  # noqa: F401,F403

DEBUG = True

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}

CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}

MEDIA_ROOT = tempfile.mkdtemp(prefix="wuro_test_media_")

EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"

# Les throttles globaux (AnonRateThrottle 120/min) pollueraient les tests qui
# enchaînent de nombreuses requêtes anonymes : on les neutralise ICI. Les
# throttles à portée explicite (auth sur login, creation sur les POST) restent
# actifs et sont testés. Les réglages de production eux-mêmes sont vérifiés
# directement depuis le module monagence.settings dans test_audit.py.
REST_FRAMEWORK = {
    **REST_FRAMEWORK,  # noqa: F405
    "DEFAULT_THROTTLE_CLASSES": [],
}
