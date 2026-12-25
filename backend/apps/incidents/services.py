from django.conf import settings
from django.utils import timezone
from django.db import IntegrityError, transaction
from .models import Incident
from apps.monitors.models import Monitor
from .tasks import send_alerts

def process_check_result(monitor_id, success, error=""):
    """
    Process the result of a monitor check and create or resolve incidents accordingly.
    """
    with transaction.atomic():
        # Lock this monitor's row so two workers can't process it at once
        monitor = Monitor.objects.select_for_update().get(pk=monitor_id)

        if success:
            monitor.consecutive_failures = 0
            was_down = monitor.current_status == Monitor.Status.DOWN
            monitor.current_status = Monitor.Status.UP
            monitor.save(update_fields=["current_status", "consecutive_failures"])

            if was_down:
                resolve_incident(monitor)

        else:
            monitor.consecutive_failures +=1
            update_fields = ["consecutive_failures"]

            if monitor.consecutive_failures >= settings.FAILURE_THRESHOLD:
                monitor.current_status = Monitor.Status.DOWN
                update_fields.append("current_status")
                open_incident(monitor, error)
            monitor.save(update_fields=update_fields)

def open_incident(monitor, error):
    try:
        with transaction.atomic():
            incident = Incident.objects.create(monitor=monitor, last_error=error[:255])
    except IntegrityError:
        return  # already open, so no new alert
    transaction.on_commit(lambda: send_alerts.delay(incident.pk, "DOWN"))


def resolve_incident(monitor):
    incident = Incident.objects.filter(
        monitor=monitor, status=Incident.Status.OPEN
    ).first()
    if not incident:
        return
    incident.status = Incident.Status.RESOLVED
    incident.resolved_at = timezone.now()
    incident.save(update_fields=["status", "resolved_at"])
    transaction.on_commit(lambda: send_alerts.delay(incident.pk, "RECOVERED"))