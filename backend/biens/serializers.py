from rest_framework import serializers
from .models import Alerte, Bien, Disponibilite, ImageBien, Localisation, Favori, Avis, QuartierGuide, RendezVous, Reservation
from core.utils import calculer_distance_km, AEROPORT_AIBD, get_sea_reference

class LocalisationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Localisation
        fields = '__all__'

class ImageBienSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImageBien
        fields = ['id', 'image', 'is_principale', 'ordre']


# --- Sérialiseur pour imbriquer les infos du quartier ---

class QuartierGuideMiniSerializer(serializers.ModelSerializer):
    distance_aeroport_km = serializers.SerializerMethodField()
    distance_mer_km = serializers.SerializerMethodField()

    class Meta:
        model = QuartierGuide
        fields = ['securite', 'ecoles', 'transport', 'prix_moyen_m2', 'biens_count', 'distance_aeroport_km', 'distance_mer_km']

    def get_distance_aeroport_km(self, obj):
        if obj.latitude and obj.longitude:
            return calculer_distance_km(obj.latitude, obj.longitude, AEROPORT_AIBD["lat"], AEROPORT_AIBD["lon"])
        return None

    def get_distance_mer_km(self, obj):
        if obj.latitude and obj.longitude and obj.ville:
            point_mer = get_sea_reference(obj.ville)
            return calculer_distance_km(obj.latitude, obj.longitude, point_mer["lat"], point_mer["lon"])
        return None
# --- Sérialiseur de localisation dédié AU DÉTAIL (pour éviter le N+1 sur les listes) ---
class LocalisationDetailSerializer(serializers.ModelSerializer):
    quartier_details = serializers.SerializerMethodField()

    class Meta:
        model = Localisation
        fields = ['id', 'ville', 'quartier', 'quartier_details']

    def get_quartier_details(self, obj):
        # On fait une seule requête optimisée pour chercher le guide correspondant
        try:
            guide = QuartierGuide.objects.get(
                ville__iexact=obj.ville,
                nom__iexact=obj.quartier
            )
            return QuartierGuideMiniSerializer(guide).data
        except QuartierGuide.DoesNotExist:
            return None



class BienListSerializer(serializers.ModelSerializer):
    localisation = LocalisationDetailSerializer(read_only=True) 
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
    localisation = LocalisationDetailSerializer(read_only=True) 
    images = ImageBienSerializer(many=True, read_only=True)
    proprietaire = serializers.StringRelatedField()
    agent_nom = serializers.CharField(source='agent.get_full_name', read_only=True)
    agent_verification = serializers.CharField(source='agent.verification.statut', read_only=True, default=None)
    agent_telephone = serializers.CharField(source='agent.telephone', read_only=True)
    agent_whatsapp = serializers.CharField(source='agent.whatsapp', read_only=True)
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
    images_supplementaires = serializers.ListField(
        child=serializers.ImageField(),
        write_only=True,
        required=False,
        max_length=10  # max 10 images par bien
    )

    class Meta:
        model = Bien
        fields = ['id', 'titre', 'description', 'prix', 'type_bien', 'localisation',
                  'surface', 'chambres', 'salles_de_bain', 'status', 'image_principale',
                  'images_supplementaires', 'equipements', 'construit_en', 'url_visite_virtuelle', 'video_url']

    def create(self, validated_data):
        image_file = validated_data.pop('image_principale', None)
        images_supp = validated_data.pop('images_supplementaires', [])
        bien = super().create(validated_data)

        ordre = 0
        if image_file:
            ImageBien.objects.create(bien=bien, image=image_file, is_principale=True, ordre=0)
            ordre = 1

        for i, img in enumerate(images_supp):
            ImageBien.objects.create(
                bien=bien,
                image=img,
                is_principale=(not image_file and i == 0),  # 1re image = principale si pas de principale
                ordre=ordre + i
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



class RendezVousSerializer(serializers.ModelSerializer):
    client_nom = serializers.CharField(source='client.get_full_name', read_only=True)
    agent_nom = serializers.CharField(source='agent.get_full_name', read_only=True)
    bien_titre = serializers.CharField(source='bien.titre', read_only=True)
    bien_image = serializers.SerializerMethodField()
    
    class Meta:
        model = RendezVous
        fields = ['id', 'bien', 'bien_titre', 'bien_image', 'client', 'client_nom', 
                  'agent', 'agent_nom', 'date', 'heure', 'notes', 'statut', 'cree_le']
        read_only_fields = ['client', 'agent', 'statut']
    
    def get_bien_image(self, obj):
        img = obj.bien.images.filter(is_principale=True).first()
        if img and img.image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(img.image.url)
            return img.image.url
        return None
    
    def validate(self, data):
        # Vérifie que le créneau n'est pas dans le passé
        from datetime import datetime
        rdv_datetime = datetime.combine(data['date'], data['heure'])
        if rdv_datetime < datetime.now():
            raise serializers.ValidationError("Le rendez-vous ne peut pas être dans le passé.")
        return data





class QuartierGuideSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    
    class Meta:
        model = QuartierGuide
        fields = ['id', 'nom', 'slug', 'ville', 'description', 'securite', 
                  'ecoles', 'transport', 'prix_moyen_m2', 'image_url', 'biens_count']
    
    def get_image_url(self, obj):
        if obj.image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.image.url)
            return obj.image.url
        return None




class AlerteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Alerte
        fields = ['id', 'type_bien', 'ville', 'prix_max', 'surface_min', 'telephone_whatsapp', 'cree_le']
        read_only_fields = ['user', 'cree_le']
    
    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)



class DisponibiliteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Disponibilite
        fields = ['id', 'date', 'prix_nuit', 'est_reserve']


class ReservationSerializer(serializers.ModelSerializer):
    bien_titre = serializers.CharField(source='bien.titre', read_only=True)
    client_nom = serializers.CharField(source='client.get_full_name', read_only=True)
    
    class Meta:
        model = Reservation
        fields = ['id', 'bien', 'bien_titre', 'client', 'client_nom', 
                  'date_debut', 'date_fin', 'prix_total', 'statut', 'cree_le']
        read_only_fields = ['client', 'prix_total', 'statut']
    
    def validate(self, data):
        # Vérifier que les dates sont libres
        bien = data['bien']
        debut = data['date_debut']
        fin = data['date_fin']
        
        if debut >= fin:
            raise serializers.ValidationError("La date de fin doit être après la date de début.")
        
        conflits = Disponibilite.objects.filter(
            bien=bien,
            date__range=[debut, fin],
            est_reserve=True
        )
        if conflits.exists():
            raise serializers.ValidationError("Certaines dates sont déjà réservées.")
        
        return data
    
    def create(self, validated_data):
        bien = validated_data['bien']
        debut = validated_data['date_debut']
        fin = validated_data['date_fin']
        
        # Calculer le prix total
        nuits = Disponibilite.objects.filter(
            bien=bien,
            date__range=[debut, fin],
            est_reserve=False
        )
        prix_total = sum(n.prix_nuit for n in nuits)
        
        reservation = Reservation.objects.create(
            **validated_data,
            client=self.context['request'].user,
            prix_total=prix_total
        )
        
        # Bloquer les dates
        nuits.update(est_reserve=True)
        
        return reservation