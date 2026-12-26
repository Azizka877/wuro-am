"""Création de la table de cache partagé (throttling anti force brute, V-05).

La table wuro_cache_table est normalement créée par « python manage.py
createcachetable » ; cette migration la crée automatiquement au déploiement
(la commande de build ne lance que migrate), de façon idempotente, pour les
deux moteurs utilisés : PostgreSQL (production) et SQLite (tests).
"""
from django.db import migrations

TABLE = "wuro_cache_table"

SQL_POSTGRES = f"""
CREATE TABLE IF NOT EXISTS {TABLE} (
    cache_key varchar(255) NOT NULL PRIMARY KEY,
    value text NOT NULL,
    expires timestamp with time zone NOT NULL
);
"""

SQL_SQLITE = f"""
CREATE TABLE IF NOT EXISTS {TABLE} (
    cache_key varchar(255) NOT NULL PRIMARY KEY,
    value text NOT NULL,
    expires datetime NOT NULL
);
"""


def creer_table_cache(apps, schema_editor):
    with schema_editor.connection.cursor() as cursor:
        if schema_editor.connection.vendor == "postgresql":
            cursor.execute(SQL_POSTGRES)
        else:
            cursor.execute(SQL_SQLITE)


def supprimer_table_cache(apps, schema_editor):
    with schema_editor.connection.cursor() as cursor:
        cursor.execute(f"DROP TABLE IF EXISTS {TABLE};")


class Migration(migrations.Migration):

    initial = True

    dependencies = []

    operations = [
        migrations.RunPython(creer_table_cache, supprimer_table_cache),
    ]
