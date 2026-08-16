from rest_framework import serializers
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import AgentVerification
User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 
                  'telephone', 'whatsapp', 'avatar', 'est_agent', 'bio', 'ville']
        read_only_fields = ['id']

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    
    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'first_name', 
                  'last_name', 'telephone', 'ville', 'est_agent']
        extra_kwargs = {
            'est_agent': {'default': False},
            'first_name': {'required': False},
            'last_name': {'required': False},
            'telephone': {'required': False},
            'ville': {'required': False},
        }
    
    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        return user

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data['user'] = UserSerializer(self.user).data
        return data




class AgentVerificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AgentVerification
        fields = ['statut', 'date_soumission', 'date_verification', 'commentaire_admin']
        read_only_fields = ['statut', 'date_soumission', 'date_verification', 'commentaire_admin']

# Modifie UserSerializer pour ajouter est_verifie
class UserSerializer(serializers.ModelSerializer):
    est_verifie = serializers.SerializerMethodField()
    verification = AgentVerificationSerializer(read_only=True)
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 
                  'telephone', 'whatsapp', 'avatar', 'est_agent', 'bio', 'ville',
                  'est_verifie', 'verification']
    
    def get_est_verifie(self, obj):
        return hasattr(obj, 'verification') and obj.verification.statut == 'verifie'