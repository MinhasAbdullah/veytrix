from rest_framework import serializers
from .models import Incident


class IncidentSerializer(serializers.ModelSerializer):
    duration_seconds = serializers.IntegerField(read_only=True)
    monitor_id = serializers.IntegerField(read_only=True)
    monitor_name = serializers.CharField(source="monitor.name", read_only=True)

    class Meta:
        model = Incident
        fields = [
            "id","monitor_id", "monitor_name", "status", "started_at", "resolved_at",
            "duration_seconds", "last_error",
        ]