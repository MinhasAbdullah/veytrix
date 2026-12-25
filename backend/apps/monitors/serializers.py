from rest_framework import serializers
from .models import Monitor
from .validators import validate_public_url

class MonitorSerializer(serializers.ModelSerializer):
    url = serializers.URLField(validators=[validate_public_url])
    discord_webhook_url = serializers.URLField(max_length=500, required=False, allow_blank=True,validators=[validate_public_url],)

    class Meta:
        model = Monitor
        fields = ['id', 'name', 'url', 'interval_seconds', 'timeout_seconds', 'is_paused', 'current_status', 'consecutive_failures', 
                  'alert_email', 'discord_webhook_url', 'created_at']
        read_only_fields = ['id', 'current_status', 'consecutive_failures', 'created_at']

    def validate_interval_seconds(self, value):
        if value < 30:
            raise serializers.ValidationError("Interval must be at least 30 seconds.")
        return value

    def validate_timeout_seconds(self, value):
        if not (1 <= value <= 30):
            raise serializers.ValidationError("Timeout must be between 1 and 30 seconds.")
        return value