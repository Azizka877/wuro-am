from rest_framework import serializers
from .models import Message
import cloudinary.uploader
from urllib.error import URLError
from cloudinary.exceptions import Error as CloudinaryError
from rest_framework.exceptions import APIException, ValidationError

class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.get_full_name', read_only=True)
    content = serializers.CharField(required=False, allow_blank=True, trim_whitespace=False)
    fichier_audio = serializers.FileField(write_only=True, required=False, allow_null=True)
    
    
    class Meta:
        model = Message
        fields = ['id', 'bien', 'sender', 'sender_name', 'receiver', 'content', 'created_at', 'is_read', "audio", "duree", "fichier_audio",]
        read_only_fields = ['sender', 'created_at', "audio", "duree"]
        
        
        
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


class StockageVocalIndisponible(APIException):
    status_code = 503
    default_detail = "L'envoi du vocal a échoué côté serveur, réessaie dans un instant."
    default_code = "stockage_vocal_indisponible"