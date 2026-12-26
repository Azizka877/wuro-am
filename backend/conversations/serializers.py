from rest_framework import serializers
from .models import Message
import cloudinary.uploader
import os
from urllib.error import URLError
from cloudinary.exceptions import Error as CloudinaryError
from rest_framework.exceptions import APIException, ValidationError

# V-09 (audit 2026-12) : le vocal était uploadé sans aucun contrôle de type ni
# de taille — Cloudinary pouvait servir d'hébergement de fichiers arbitraires
# (.exe, .html) et générer des coûts. Whitelist alignée sur les formats réellement
# produits par le composant d'enregistrement du front.
EXTENSIONS_AUDIO = [".webm", ".mp4", ".m4a", ".mp3", ".ogg", ".wav", ".aac"]
TAILLE_MAX_AUDIO = 5 * 1024 * 1024  # 5 Mo

class StockageVocalIndisponible(APIException):
    status_code = 503
    default_detail = "L'envoi du vocal a échoué côté serveur, réessaie dans un instant."
    default_code = "stockage_vocal_indisponible"

class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.get_full_name', read_only=True)
    content = serializers.CharField(required=False, allow_blank=True, trim_whitespace=False)
    fichier_audio = serializers.FileField(write_only=True, required=False, allow_null=True)
    
    
    class Meta:
        model = Message
        fields = ['id', 'bien', 'sender', 'sender_name', 'receiver', 'content', 'created_at', 'is_read', "audio", "duree", "fichier_audio",]
        read_only_fields = ['sender', 'created_at', "audio", "duree"]
        
        
        
    def validate_fichier_audio(self, value):
        if value in (None, ""):
            return value
        ext = os.path.splitext(value.name)[1].lower()
        if ext not in EXTENSIONS_AUDIO:
            raise ValidationError(
                "Format audio non supporté. Formats acceptés : webm, mp4, m4a, mp3, ogg, wav, aac."
            )
        if value.size > TAILLE_MAX_AUDIO:
            raise ValidationError("Le vocal ne doit pas dépasser 5 Mo.")
        return value

    def validate(self, attrs):
        contenu = (attrs.get("content") or "").strip()
        if not contenu and not attrs.get("fichier_audio"):
            raise ValidationError("Le message est vide.")
        return attrs

    def create(self, validated_data):
        fichier = validated_data.pop("fichier_audio", None)
        if fichier:
            try:
                duree = int(self.initial_data.get("duree"))
            except (TypeError, ValueError):
                duree = None
            try:
                resultat = cloudinary.uploader.upload(
                    fichier,
                    resource_type="video",   # Cloudinary traite l'audio comme de la vidéo
                    folder="wuro_am/vocaux",
                )
            except (CloudinaryError, URLError):
                raise StockageVocalIndisponible
            validated_data["audio"] = resultat["secure_url"]
            validated_data["duree"] = duree
        return super().create(validated_data)