from rest_framework import serializers

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "type_notification", "titre", "corps", "url", "lu", "cree_le"]
        read_only_fields = ["type_notification", "titre", "corps", "url", "cree_le"]