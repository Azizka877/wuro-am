from rest_framework import serializers
import phonenumbers
from django.core.exceptions import ValidationError
from .models import ContactMessage


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ["id", "nom", "email", "telephone", "sujet", "message", "cree_le"]
        read_only_fields = ["id", "cree_le"]
    
    
   

def valider_telephone(value):
    try:
        if not phonenumbers.is_valid_number(phonenumbers.parse(value)):
            raise ValidationError("Numéro de téléphone invalide.")
    except phonenumbers.NumberParseException:
        raise ValidationError("Numéro de téléphone invalide.")