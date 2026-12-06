from django.contrib import admin
from .models import Incident


@admin.register(Incident)
class IncidentAdmin(admin.ModelAdmin):
    list_display = ("monitor", "status", "started_at", "resolved_at", "last_error")
    list_filter = ("status",)
    

