from django.contrib import admin

from .models import Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ["user", "titre", "lu", "cree_le"]
    list_filter = ["lu", "type_notification"]