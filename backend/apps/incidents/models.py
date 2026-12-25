from django.db import models
from django.db.models import Q

class Incident(models.Model):
    class Status(models.TextChoices):
        OPEN = "OPEN","Open"
        RESOLVED = "RESOLVED", "Resolved"

    monitor = models.ForeignKey("monitors.Monitor", on_delete=models.CASCADE, related_name="incidents")
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.OPEN)
    started_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    last_error = models.TextField(max_length=255, blank=True)

    class Meta:
        ordering = ["-started_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["monitor"],
                condition=Q(status="OPEN"),
                name="one_open_incident_per_monitor",
            )
        ]

    @property
    def duration_seconds(self):
        if self.resolved_at:
            return int((self.resolved_at - self.started_at).total_seconds())
        return None

    def __str__(self):
        return f"{self.monitor.name} - {self.status}"

class NotificationLog(models.Model):
    class Channel(models.TextChoices):
        EMAIL = "EMAIL", "Email"
        DISCORD = "DISCORD", "Discord"

    class Event(models.TextChoices):
        DOWN = "DOWN", "Down"
        RECOVERED = "RECOVERED", "Recovered"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        SENT = "SENT", "Sent"
        FAILED = "FAILED", "Failed"
    
    incident = models.ForeignKey(Incident, on_delete=models.CASCADE, related_name="notifications")
    channel = models.CharField(max_length=20, choices=Channel.choices)
    event = models.CharField(max_length=20, choices=Event.choices)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    attempts = models.PositiveIntegerField(default=0)
    error = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    sent_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-sent_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["incident", "channel", "event"],
                name="one_log_per_incident_channel_event",
            )
        ]


    