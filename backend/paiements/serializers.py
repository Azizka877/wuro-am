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
    telephone = serializers.CharField(max_length=20, required=False, allow_blank=True)