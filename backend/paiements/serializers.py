from rest_framework import serializers
from .models import PaiementVisite

class PaiementVisiteSerializer(serializers.ModelSerializer):
    bien_titre = serializers.CharField(source='bien.titre', read_only=True)
    
    class Meta:
        model = PaiementVisite
        fields = ['id', 'user', 'bien', 'bien_titre', 'montant', 'status', 
                  'paydunya_invoice_url', 'telephone', 'created_at']
        read_only_fields = ['status', 'paydunya_invoice_url', 'user']

class InitierPaiementSerializer(serializers.Serializer):
    bien_id = serializers.IntegerField()
    date = serializers.DateField()            # ⬅️ requis : pas de paiement sans créneau
    heure = serializers.TimeField()           # ⬅️ requis
    notes = serializers.CharField(required=False, allow_blank=True, max_length=500)
    telephone = serializers.CharField(max_length=20, required=False, allow_blank=True)

    def validate_date(self, value):
        from django.utils import timezone
        if value < timezone.localdate():
            raise serializers.ValidationError("La date ne peut pas être dans le passé.")
        return value