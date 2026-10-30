from django.contrib import admin

from .models import ContactMessage


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ("nom", "email", "telephone", "sujet", "traite", "cree_le")
    list_filter = ("sujet", "traite", "cree_le")
    search_fields = ("nom", "email", "message")
    list_editable = ("traite",)
    readonly_fields = ("cree_le",)
    date_hierarchy = "cree_le"