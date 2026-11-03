from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response

from .models import DocumentDossier, Dossier
from .serializers import DossierSerializer

TAILLE_MAX = 10 * 1024 * 1024  # 10 Mo


class DossierViewSet(viewsets.GenericViewSet):
    """Le dossier de location de l'utilisateur connecté. Jamais de listing public."""
    serializer_class = DossierSerializer
    permission_classes = [permissions.IsAuthenticated]

    def _get_dossier(self):
        dossier, _ = Dossier.objects.get_or_create(user=self.request.user)
        return dossier

    @action(detail=False, methods=["get"])
    def mon_dossier(self, request):
        return Response(self.get_serializer(self._get_dossier()).data)

    @mon_dossier.mapping.patch
    def maj_dossier(self, request):
        serializer = self.get_serializer(self._get_dossier(), data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    @action(detail=False, methods=["post"], parser_classes=[MultiPartParser, FormParser])
    def ajouter_document(self, request):
        fichier = request.FILES.get("fichier")
        if not fichier:
            return Response({"fichier": "Ce champ est obligatoire."}, status=400)
        if fichier.size > TAILLE_MAX:
            return Response({"fichier": "Fichier trop volumineux (max 10 Mo)."}, status=400)
        type_doc = request.data.get("type")
        if type_doc not in DocumentDossier.Type.values:
            return Response({"type": "Type de document invalide."}, status=400)

        doc = DocumentDossier.objects.create(
            dossier=self._get_dossier(), type=type_doc, fichier=fichier, nom=fichier.name
        )
        return Response({"id": doc.id, "type": doc.type, "nom": doc.nom}, status=201)

    @action(detail=False, methods=["delete"], url_path=r"documents/(?P<pk>\d+)")
    def supprimer_document(self, request, pk=None):
        doc = DocumentDossier.objects.filter(dossier=self._get_dossier(), pk=pk).first()
        if not doc:
            return Response({"detail": "Document introuvable."}, status=404)
        if doc.fichier:  # API storage : marche en local ET sur Cloudinary
            try:
                doc.fichier.delete(save=False)
            except Exception:
                pass
        doc.delete()
        return Response(status=204)