from rest_framework import serializers
from .models import Alerte, Bien, Disponibilite, ImageBien, Localisation, Favori, Avis, QuartierGuide, RendezVous, Reservation
from core.utils import calculer_distance_km, AEROPORT_AIBD, get_sea_reference
from django.core.cache import cache
from django.db import transaction
from urllib.error import URLError

from cloudinary.exceptions import Error as CloudinaryError
from rest_framework.exceptions import APIException


class StockageImagesIndisponible(APIException):
    """Erreur 503 propre si Cloudinary echoue, au lieu d'un 500 brut."""
    status_code = 503
    default_detail = ("Le service d'hébergement des images est momentanément "
                      "indisponible. Le bien n'a pas été enregistré, réessaie.")
    default_code = "stockage_indisponible"

class LocalisationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Localisation
        fields = '__all__'

class ImageBienSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImageBien
        fields = ['id', 'image', 'is_principale', 'ordre']


# --- Mixin partagée : source unique de vérité des distances du quartier ---
class QuartierDistancesMixin(serializers.Serializer):
    """Utilisée par QuartierGuideMiniSerializer ET QuartierGuideSerializer.
    Renvoie None pour les quartiers sans coordonnées ou sans référence mer.
    Hérite de serializers.Serializer : sans ça, DRF ignore les champs déclarés
    (la métaclass SerializerMetaclass ne s'exécute pas sur une classe pure)."""
    distance_aeroport_km = serializers.SerializerMethodField()
    distance_mer_km = serializers.SerializerMethodField()

    def get_distance_aeroport_km(self, obj):
        if obj.latitude and obj.longitude:
            return calculer_distance_km(obj.latitude, obj.longitude,
                                        AEROPORT_AIBD["lat"], AEROPORT_AIBD["lon"])
        return None

    def get_distance_mer_km(self, obj):
        if obj.latitude and obj.longitude and obj.ville:
            point_mer = get_sea_reference(obj.ville)
            if point_mer is None:  # ville intérieure : pas de référence mer
                return None
            return calculer_distance_km(obj.latitude, obj.longitude,
                                        point_mer["lat"], point_mer["lon"])
        return None

class QuartierGuideMiniSerializer(QuartierDistancesMixin, serializers.ModelSerializer):
    class Meta:
        model = QuartierGuide
        fields = ['securite', 'ecoles', 'transport', 'prix_moyen_m2', 'biens_count',
                  'distance_aeroport_km', 'distance_mer_km']
        
        
# --- Sérialiseur de localisation dédié AU DÉTAIL (pour éviter le N+1 sur les listes) ---
class LocalisationDetailSerializer(serializers.ModelSerializer):
    quartier_details = serializers.SerializerMethodField()

    class Meta:
        model = Localisation
        fields = ['id', 'ville', 'quartier', 'quartier_details']

    def get_quartier_details(self, obj):
        if not obj.ville or not obj.quartier:
            return None
        # Cache 5 min : ~1 requête par (ville, quartier) au lieu de 1 par bien
        key = f"qguide:{obj.ville.strip().lower()}:{obj.quartier.strip().lower()}"
        data = cache.get(key)
        if data is None:
            guide = QuartierGuide.objects.filter(
                ville__iexact=obj.ville, nom__iexact=obj.quartier,
            ).first()
            # False = "absent en base" → mis en cache aussi, pour ne pas re-query
            data = QuartierGuideMiniSerializer(guide).data if guide else False
            cache.set(key, data, 300)
        return data or None


class BienListSerializer(serializers.ModelSerializer):
    localisation = LocalisationDetailSerializer(read_only=True) 
    image_principale = serializers.SerializerMethodField()
    agent_nom = serializers.CharField(source='agent.get_full_name', read_only=True)
    est_favori = serializers.SerializerMethodField()
    agent_verification = serializers.CharField(source='agent.verification.statut', read_only=True, default=None)
    latitude = serializers.FloatField(source="localisation.latitude", read_only=True, default=None)
    longitude = serializers.FloatField(source="localisation.longitude", read_only=True, default=None)
    
    
    class Meta:
        model = Bien
        fields = ['id', 'titre', 'prix', 'type_bien', 'localisation', 'surface', 
                  'chambres', 'salles_de_bain', 'status', 'image_principale', 
                  'agent_nom', 'agent_verification', 'est_featured', 'est_favori', 'date_creation', 'latitude', 'longitude', 'type_transaction']

    def get_image_principale(self, obj):
        imgs = list(obj.images.all())
        img = next((i for i in imgs if i.is_principale), imgs[0] if imgs else None)
        if img and img.image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(img.image.url)
            return img.image.url
        return None
    
    def get_est_favori(self, obj):
        """True si le bien est dans les favoris de l'utilisateur connecté.
        Utilise l'annotation est_favori_user posée par BienViewSet (0 requête)
        ; retombe sur la requête unitaire pour les vues sans annotation
        (featured, recommandations...)."""
        annotated = getattr(obj, 'est_favori_user', None)
        if annotated is not None:
            return bool(annotated)
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.favoris.filter(user=request.user).exists()
        return False
    
    
class BienDetailSerializer(serializers.ModelSerializer):
    localisation = LocalisationDetailSerializer(read_only=True) 
    images = ImageBienSerializer(many=True, read_only=True)
    agent_nom = serializers.CharField(source='agent.get_full_name', read_only=True)
    agent_verification = serializers.CharField(source='agent.verification.statut', read_only=True, default=None)
    agent_telephone = serializers.CharField(source='agent.telephone', read_only=True)
    agent_whatsapp = serializers.CharField(source='agent.whatsapp', read_only=True)
    
    latitude = serializers.FloatField(source="localisation.latitude", read_only=True, default=None)
    longitude = serializers.FloatField(source="localisation.longitude", read_only=True, default=None)

    # SEC-08 (audit 2026-12) : fields='__all__' exposait publiquement le nom du
    # propriétaire privé, son id et les métadonnées de cycle de vie (deleted_at,
    # date_modification, is_active). Le propriétaire n'est visible que de lui-
    # même, de son agent et du staff ; les métadonnées sortent de la réponse.
    proprietaire = serializers.SerializerMethodField()
    proprietaire_id = serializers.SerializerMethodField()
    
    class Meta:
        model = Bien
        fields = [
            'id', 'titre', 'description', 'prix', 'type_bien', 'type_transaction',
            'localisation', 'images', 'surface', 'chambres', 'salles_de_bain',
            'status', 'equipements', 'construit_en', 'url_visite_virtuelle',
            'video_url', 'date_creation', 'est_featured',
            'agent_nom', 'agent_verification', 'agent_telephone', 'agent_whatsapp',
            'latitude', 'longitude', 'proprietaire', 'proprietaire_id',
        ]

    def _voir_proprietaire(self, obj) -> bool:
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not (user and user.is_authenticated):
            return False
        return user.is_staff or obj.proprietaire_id == user.id or obj.agent_id == user.id

    def get_proprietaire(self, obj):
        if not self._voir_proprietaire(obj):
            return None
        return obj.proprietaire.get_full_name() or obj.proprietaire.username

    def get_proprietaire_id(self, obj):
        return obj.proprietaire_id if self._voir_proprietaire(obj) else None

class FavoriSerializer(serializers.ModelSerializer):
    bien = BienListSerializer(read_only=True)
    # V-11 (audit 2026-12) : aucun champ inscriptible → POST /api/favoris/
    # levait une IntegrityError (500). bien_id est désormais le champ d'entrée,
    # filtré sur les biens actifs ; l'utilisateur reste forcé côté vue.
    bien_id = serializers.PrimaryKeyRelatedField(
        queryset=Bien.objects.filter(is_active=True), write_only=True
    )
    
    class Meta:
        model = Favori
        fields = ['id', 'bien', 'bien_id', 'date_ajout']

    def create(self, validated_data):
        validated_data['bien'] = validated_data.pop('bien_id')
        return super().create(validated_data)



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
                  'images_supplementaires', 'equipements', 'construit_en', 'url_visite_virtuelle', 'video_url', 'type_transaction']

    def create(self, validated_data):
        image_file = validated_data.pop('image_principale', None)
        images_supp = validated_data.pop('images_supplementaires', [])

        try:
            with transaction.atomic():
                bien = super().create(validated_data)

                ordre = 0
                if image_file:
                    ImageBien.objects.create(bien=bien, image=image_file,
                                             is_principale=True, ordre=0)
                    ordre = 1

                for i, img in enumerate(images_supp):
                    ImageBien.objects.create(
                        bien=bien,
                        image=img,
                        is_principale=(not image_file and i == 0),  # 1re image = principale si pas de principale
                        ordre=ordre + i
                    )
        except (CloudinaryError, URLError):
            # transaction.atomic() a déjà annulé le Bien et les images déjà insérées
            raise StockageImagesIndisponible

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

        # SEC-09 (audit 2026-12) : l'agent ou le propriétaire du bien pouvait
        # s'auto-attribuer des notes (fausses évaluations).
        if request and request.method == 'POST':
            bien = data.get('bien')
            if bien and (bien.agent == request.user or bien.proprietaire == request.user):
                raise serializers.ValidationError(
                    "Vous ne pouvez pas laisser un avis sur votre propre bien."
                )
            if bien and Avis.objects.filter(bien=bien, auteur=request.user).exists():
                raise serializers.ValidationError(
                    "Vous avez déjà laissé un avis sur ce bien."
                )

        # V-04 (audit 2026-12) : un PATCH ne doit pas déplacer l'avis vers un
        # autre bien (falsification croisée).
        if request and request.method in ('PATCH', 'PUT') and self.instance:
            if 'bien' in data and data['bien'] != self.instance.bien:
                raise serializers.ValidationError(
                    "Le bien d'un avis ne peut pas être modifié."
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





class QuartierGuideSerializer(QuartierDistancesMixin, serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    latitude = serializers.FloatField(allow_null=True)
    longitude = serializers.FloatField(allow_null=True)

    class Meta:
        model = QuartierGuide
        fields = ['id', 'nom', 'slug', 'ville', 'description', 'securite',
                  'ecoles', 'transport', 'prix_moyen_m2', 'image_url',
                  'biens_count', 'latitude', 'longitude',
                  'distance_aeroport_km', 'distance_mer_km']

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
        fields = [
            "id", "type_transaction", "type_bien", "ville",
            "prix_min", "prix_max", "surface_min", "chambres",
            "telephone_whatsapp", "active", "derniere_notif", "cree_le",
        ]
        read_only_fields = ["derniere_notif", "cree_le"]
    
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
        
        # SEC-12 (audit 2026-12) : la vérification-puis-action n'était pas
        # atomique — deux requêtes simultanées pouvaient réserver le même
        # créneau payé. select_for_update() verrouille les lignes de
        # disponibilité jusqu'à la fin de la transaction.
        with transaction.atomic():
            nuits = list(Disponibilite.objects.select_for_update().filter(
                bien=bien,
                date__range=[debut, fin],
                est_reserve=False
            ))
            if len(nuits) < (fin - debut).days + 1:
                raise serializers.ValidationError("Certaines dates sont déjà réservées.")

            prix_total = sum(n.prix_nuit for n in nuits)
            # « client » arrive dans validated_data via perform_create → on le
            # retire pour le repasser explicitement (sinon doublon de kwarg).
            validated_data.pop('client', None)
            reservation = Reservation.objects.create(
                **validated_data,
                client=self.context['request'].user,
                prix_total=prix_total
            )
            # Bloquer les dates
            Disponibilite.objects.filter(
                pk__in=[n.pk for n in nuits]
            ).update(est_reserve=True)
        
        return reservation