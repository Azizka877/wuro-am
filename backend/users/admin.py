from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User
from .models import AgentVerification

@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (
        ('Profil MonAgence', {'fields': ('telephone', 'whatsapp', 'avatar', 'est_agent', 'bio', 'ville')}),
    )
    list_display = ['username', 'email', 'first_name', 'last_name', 'est_agent', 'ville']
    list_filter = ['est_agent', 'ville', 'is_staff']


@admin.register(AgentVerification)
class AgentVerificationAdmin(admin.ModelAdmin):
    list_display = ['user', 'statut', 'date_soumission', 'date_verification']
    list_filter = ['statut', 'date_soumission']
    search_fields = ['user__username', 'user__first_name', 'user__last_name']
    readonly_fields = ['date_soumission']
    list_editable = ['statut']
    
    fieldsets = (
        (None, {
            'fields': ('user', 'statut', 'date_soumission', 'date_verification')
        }),
        ('Documents', {
            'fields': ('piece_identite', 'carte_pro')
        }),
        ('Admin', {
            'fields': ('commentaire_admin',)
        }),
    )