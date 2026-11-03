from django.contrib import admin
from .models import DocumentDossier, Dossier


class DocumentDossierInline(admin.TabularInline):
    model = DocumentDossier
    extra = 0


@admin.register(Dossier)
class DossierAdmin(admin.ModelAdmin):
    list_display = ("user", "profession", "statut", "complet", "maj_le")
    inlines = [DocumentDossierInline]


@admin.register(DocumentDossier)
class DocumentDossierAdmin(admin.ModelAdmin):
    list_display = ("type", "nom", "dossier", "televerse_le")
    list_filter = ("type",)