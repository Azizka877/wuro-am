from django.contrib import admin
from .models import Localisation, Bien, ImageBien, Favori

class ImageBienInline(admin.TabularInline):
    model = ImageBien
    extra = 1

@admin.register(Localisation)
class LocalisationAdmin(admin.ModelAdmin):
    list_display = ['ville', 'quartier', 'region']
    search_fields = ['ville', 'quartier']

@admin.register(Bien)
class BienAdmin(admin.ModelAdmin):
    list_display = ['titre', 'type_bien', 'prix', 'status', 'localisation', 'date_creation']
    list_filter = ['type_bien', 'status', 'localisation__ville', 'est_featured']
    search_fields = ['titre', 'description']
    inlines = [ImageBienInline]

@admin.register(Favori)
class FavoriAdmin(admin.ModelAdmin):
    list_display = ['user', 'bien', 'date_ajout']