from rest_framework import serializers

from .models import DocumentDossier, Dossier

TYPES_REVENUS = {DocumentDossier.Type.BULLETIN_SALAIRE, DocumentDossier.Type.CONTRAT_TRAVAIL}


class DocumentDossierSerializer(serializers.ModelSerializer):
    type_display = serializers.CharField(source="get_type_display", read_only=True)
    url = serializers.SerializerMethodField()

    class Meta:
        model = DocumentDossier
        fields = ["id", "type", "type_display", "nom", "url", "televerse_le"]
        read_only_fields = fields

    def get_url(self, obj):
        return obj.fichier.url if obj.fichier else ""


class DossierSerializer(serializers.ModelSerializer):
    documents = DocumentDossierSerializer(many=True, read_only=True)
    types_presents = serializers.SerializerMethodField()
    documents_manquants = serializers.SerializerMethodField()
    complet = serializers.SerializerMethodField()

    class Meta:
        model = Dossier
        fields = [
            "id", "profession", "employeur", "revenu_mensuel", "statut",
            "documents", "types_presents", "documents_manquants", "complet",
            "cree_le", "maj_le",
        ]
        read_only_fields = ["id", "statut", "documents", "types_presents",
                            "documents_manquants", "complet", "cree_le", "maj_le"]

    def get_types_presents(self, obj):
        return list(obj.documents.values_list("type", flat=True))

    def get_documents_manquants(self, obj):
        presentes = set(self.get_types_presents(obj))
        manquants = []
        if DocumentDossier.Type.CNI not in presentes:
            manquants.append("cni")
        if not (presentes & TYPES_REVENUS):
            manquants.append("justificatif_revenu")
        return manquants

    def get_complet(self, obj):
        return not self.get_documents_manquants(obj)