from rest_framework import serializers
from .models import Bien, ImageBien, Localisation, Favori, Avis

class LocalisationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Localisation
        fields = '__all__'

class ImageBienSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImageBien
        fields = ['id', 'image', 'is_principale', 'ordre']

class BienListSerializer(serializers.ModelSerializer):
    localisation = LocalisationSerializer(read_only=True)
    image_principale = serializers.SerializerMethodField()
    agent_nom = serializers.CharField(source='agent.get_full_name', read_only=True)
    est_favori = serializers.SerializerMethodField()
    agent_verification = serializers.CharField(source='agent.verification.statut', read_only=True, default=None)
    
    class Meta:
        model = Bien
        fields = ['id', 'titre', 'prix', 'type_bien', 'localisation', 'surface', 
                  'chambres', 'salles_de_bain', 'status', 'image_principale', 
                  'agent_nom', 'agent_verification', 'est_featured', 'est_favori', 'date_creation']

    def get_image_principale(self, obj):
        img = obj.images.filter(is_principale=True).first()
        if not img:
            img = obj.images.first()
        if img and img.image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(img.image.url)
            return img.image.url
        return None
    
    def get_est_favori(self, obj):  # ⬅️ CETTE MÉTHODE MANQUAIT
        """Vérifie si l'utilisateur connecté a ce bien dans ses favoris"""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.favoris.filter(user=request.user).exists()
        return False
    
    
class BienDetailSerializer(serializers.ModelSerializer):
    localisation = LocalisationSerializer(read_only=True)
    images = ImageBienSerializer(many=True, read_only=True)
    proprietaire = serializers.StringRelatedField()
    agent_nom = serializers.CharField(source='agent.get_full_name', read_only=True)
    agent_verification = serializers.CharField(source='agent.verification.statut', read_only=True, default=None)
    class Meta:
        model = Bien
        fields = '__all__'

class FavoriSerializer(serializers.ModelSerializer):
    bien = BienListSerializer(read_only=True)
    
    class Meta:
        model = Favori
        fields = ['id', 'bien', 'date_ajout']



class BienCreateUpdateSerializer(serializers.ModelSerializer):
    localisation = serializers.PrimaryKeyRelatedField(queryset=Localisation.objects.all())
    image_principale = serializers.ImageField(required=False, allow_null=True, write_only=True)
    
    class Meta:
        model = Bien
        fields = ['id', 'titre', 'description', 'prix', 'type_bien', 'localisation',
                  'surface', 'chambres', 'salles_de_bain', 'status', 'image_principale',
                  'equipements', 'construit_en','url_visite_virtuelle']
    
    def create(self, validated_data):
        image_file = validated_data.pop('image_principale', None)
        bien = super().create(validated_data)
        
        if image_file:
            ImageBien.objects.create(
                bien=bien,
                image=image_file,
                is_principale=True,
                ordre=0
            )
        return bien
    
    def update(self, instance, validated_data):
        image_file = validated_data.pop('image_principale', None)
        bien = super().update(instance, validated_data)
        
        if image_file:
            instance.images.filter(is_principale=True).update(is_principale=False)
            ImageBien.objects.create(
                bien=bien,
                image=image_file,
                is_principale=True,
                ordre=0
            )
        return bien



class AvisSerializer(serializers.ModelSerializer):
    auteur_nom = serializers.CharField(source='auteur.get_full_name', read_only=True)
    auteur_initiales = serializers.SerializerMethodField()
    date_formattee = serializers.SerializerMethodField()
    
    class Meta:
        model = Avis
        fields = ['id', 'bien', 'auteur', 'auteur_nom', 'auteur_initiales', 
                  'note', 'commentaire', 'date_creation', 'date_formattee']
        read_only_fields = ['auteur', 'date_creation']
    
    def get_auteur_initiales(self, obj):
        if obj.auteur.first_name and obj.auteur.last_name:
            return f"{obj.auteur.first_name[0]}{obj.auteur.last_name[0]}".upper()
        return obj.auteur.username[:2].upper()
    
    def get_date_formattee(self, obj):
        from django.utils import formats
        return formats.date_format(obj.date_creation, format="j F Y")
    
    def validate(self, data):
        request = self.context.get('request')
        if request and request.method == 'POST':
            bien = data.get('bien')
            if Avis.objects.filter(bien=bien, auteur=request.user).exists():
                raise serializers.ValidationError(
                    "Vous avez déjà laissé un avis sur ce bien."
                )
        return data