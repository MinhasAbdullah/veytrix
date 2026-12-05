from django.contrib import admin
from .models import Monitor, CheckResult


@admin.register(Monitor)
class MonitorAdmin(admin.ModelAdmin):
    list_display = ("name", "url", "current_status", "consecutive_failures", "is_paused")


@admin.register(CheckResult)
class CheckResultAdmin(admin.ModelAdmin):
    list_display = ("monitor", "is_success", "status_code", "response_time_ms", "error_message", "checked_at")
    list_filter = ("is_success", "monitor")