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

    