from rest_framework import serializers
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import AgentVerification, VerificationStatus
from django.contrib.auth.password_validation import validate_password
import phonenumbers

User = get_user_model()


def valider_numero_profil(value):
        """Format E.164 attendu (+221...). Tolère vide (champ optionnel)."""
        if not value:
            return
        try:
            if not phonenumbers.is_valid_number(phonenumbers.parse(value)):
                raise serializers.ValidationError("Numéro de téléphone invalide.")
        except phonenumbers.NumberParseException:
            raise serializers.ValidationError("Numéro de téléphone invalide.")
        
        

class AgentVerificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AgentVerification
        fields = [
            'piece_identite',     
            'carte_pro',
            'statut', 
            'date_soumission', 
            'date_verification', 
            'commentaire_admin'
        ]
        read_only_fields = [
            'statut', 
            'date_soumission', 
            'date_verification', 
            'commentaire_admin'
        ]


class UserSerializer(serializers.ModelSerializer):
    est_verifie = serializers.SerializerMethodField()
    verification = AgentVerificationSerializer(read_only=True)
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 
            'telephone', 'whatsapp', 'avatar', 'est_agent', 'bio', 'ville',
            'est_verifie', 'verification'
        ]
        extra_kwargs = {
          'telephone': {'validators': [valider_numero_profil]},
          'whatsapp': {'validators': [valider_numero_profil]},
        }
        read_only_fields = ['est_agent', 'email', 'username']
    
    def get_est_verifie(self, obj):
        return hasattr(obj, "verification") and obj.verification.statut == VerificationStatus.APPROUVE
    
    
    

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, max_length=128)

    class Meta:
        model = User
        fields = [
            'username', 'email', 'password', 'first_name',
            'last_name', 'telephone', 'ville', 'est_agent'
        ]
        extra_kwargs = {
            'est_agent': {'default': False},
            'first_name': {'required': False},
            'last_name': {'required': False},
            'telephone': {'required': False},
            'ville': {'required': False},
        }

    def validate_password(self, value):          # ← LA méthode manquante
        validate_password(value)                 # applique ta config settings
        return value

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        return user

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data['user'] = UserSerializer(self.user).data  # ← OK maintenant : UserSerializer est défini avant
        return data



class ChangePasswordSerializer(serializers.Serializer):
    """Vérifie l'ancien mot de passe, valide et pose le nouveau."""
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True)

    def validate_old_password(self, value):
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("Mot de passe actuel incorrect.")
        return value

    def validate_new_password(self, value):
        # validate_password(value, user=...) active aussi le validateur
        # de similarité avec les attributs du compte (nom, email...)
        validate_password(value, user=self.context["request"].user)
        return value

    def save(self):
        user = self.context["request"].user
        user.set_password(self.validated_data["new_password"])
        user.save(update_fields=["password"])
        return user