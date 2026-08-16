# conversations/apps.py

from django.apps import AppConfig

class ConversationsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'conversations'

    def ready(self):
        """
        Importe les signaux pour qu'ils soient enregistrés au démarrage de Django.
        """
        import conversations.models  # Cela charge le signal @receiver