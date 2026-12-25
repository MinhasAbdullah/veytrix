import httpx
from celery import shared_task
from django.core.mail import send_mail
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.monitors.validators import validate_public_url
from .models import Incident, NotificationLog


def build_message(incident, event):
    m = incident.monitor
    if event == NotificationLog.Event.DOWN:
        subject = f"[DOWN] {m.name} is down"
        body = (
            f"{m.name} ({m.url}) is DOWN.\n"
            f"Error: {incident.last_error or 'unknown'}\n"
            f"Started at: {incident.started_at:%Y-%m-%d %H:%M:%S} UTC"
        )
    else:
        subject = f"[RECOVERED] {m.name} is back up"
        body = (
            f"{m.name} ({m.url}) is UP again.\n"
            f"Downtime: {incident.duration_seconds} seconds"
        )
    return subject, body


def send_email(incident, event):
    subject, body = build_message(incident, event)
    send_mail(subject, body, None, [incident.monitor.alert_email])


def send_discord(incident, event):
    url = incident.monitor.discord_webhook_url
    validate_public_url(url)  # SSRF check right before sending
    subject, body = build_message(incident, event)
    response = httpx.post(
        url,
        json={"content": f"**{subject}**\n{body}"},
        timeout=10,
        follow_redirects=False,
    )
    response.raise_for_status()


@shared_task
def send_alerts(incident_id, event):
    """Fan out: one task per channel the monitor has configured."""
    try:
        incident = Incident.objects.select_related("monitor").get(pk=incident_id)
    except Incident.DoesNotExist:
        return
    if incident.monitor.alert_email:
        send_alert.delay(incident_id, event, NotificationLog.Channel.EMAIL)
    if incident.monitor.discord_webhook_url:
        send_alert.delay(incident_id, event, NotificationLog.Channel.DISCORD)


@shared_task(bind=True, max_retries=5)
def send_alert(self, incident_id, event, channel):
    try:
        incident = Incident.objects.select_related("monitor").get(pk=incident_id)
    except Incident.DoesNotExist:
        return

    log, _ = NotificationLog.objects.get_or_create(
        incident=incident, channel=channel, event=event
    )
    if log.status == NotificationLog.Status.SENT:
        return  # already delivered, never send twice

    log.attempts += 1
    try:
        if channel == NotificationLog.Channel.EMAIL:
            send_email(incident, event)
        else:
            send_discord(incident, event)
    except ValidationError:
        # Blocked by SSRF check. Retrying will not help.
        log.status = NotificationLog.Status.FAILED
        log.error = "Webhook URL is not allowed"
        log.save()
        return
    except Exception as exc:
        log.status = NotificationLog.Status.FAILED
        log.error = f"{type(exc).__name__}: {exc}"[:255]
        log.save()
        if self.request.retries >= self.max_retries:
            return  # give up
        # wait 30s, 60s, 120s, 240s, 480s
        raise self.retry(exc=exc, countdown=30 * 2 ** self.request.retries)

    log.status = NotificationLog.Status.SENT
    log.sent_at = timezone.now()
    log.error = ""
    log.save()