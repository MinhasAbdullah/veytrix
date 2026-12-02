from django.db import models
from django.conf import settings

class Monitor(models.Model):
    class Status(models.TextChoices):
        UNKNOWN = 'unknown', 'Unknown'
        UP = 'up', 'Up'
        DOWN = 'down', 'Down'

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='monitors')
    name = models.CharField(max_length=100)
    url = models.URLField(max_length=500)
    interval_seconds = models.PositiveIntegerField(default=60)
    timeout_seconds = models.PositiveIntegerField(default=10)
    is_paused = models.BooleanField(default=False)
    current_status = models.CharField(max_length=10, choices=Status.choices, default=Status.UNKNOWN)
    consecutive_failures = models.PositiveIntegerField(default=0)
    alert_email = models.EmailField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']


    def __str__(self):
        return f"{self.name} ({self.url})"
