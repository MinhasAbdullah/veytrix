from django.contrib import admin
from .models import Incident, NotificationLog


@admin.register(Incident)
class IncidentAdmin(admin.ModelAdmin):
    list_display = ("monitor", "status", "started_at", "resolved_at", "last_error")
    list_filter = ("status",)

@admin.register(NotificationLog)
class NotificationlogAdmin(admin.ModelAdmin):
    list_display = ("incident", "channel", "event", "status", "attempts", "error", "created_at")
    list_filter = ("status", "channel", "event")
    

