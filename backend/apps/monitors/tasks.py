import time

import httpx
from celery import shared_task
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from apps.incidents.services import process_check_result

from .models import CheckResult, Monitor
from .validators import validate_public_url
from .realtime import broadcast_monitor_update
from datetime import timedelta


@shared_task
def dispatch_due_checks():
    now = timezone.now()
    for m in Monitor.objects.filter(is_paused=False):
        due = (
            m.last_checked_at is None
            or (now - m.last_checked_at).total_seconds() >= m.interval_seconds
        )
        if due:
            Monitor.objects.filter(pk=m.pk).update(last_checked_at=now)
            check_monitor.delay(m.pk)


@shared_task
def check_monitor(monitor_id):
    try:
        monitor = Monitor.objects.get(pk=monitor_id)
    except Monitor.DoesNotExist:
        return

    status_code = None
    response_time_ms = None
    error = ""
    success = False

    # 1. SSRF check
    try:
        validate_public_url(monitor.url)
    except ValidationError as e:
        error = " ".join(str(d) for d in e.detail)
    else:
        # 2. Send the request
        start = time.monotonic()
        try:
            with httpx.Client(
                timeout=monitor.timeout_seconds, follow_redirects=False
            ) as client:
                response = client.get(monitor.url)

            response_time_ms = int((time.monotonic() - start) * 1000)
            status_code = response.status_code
            success = 200 <= status_code < 400
            if not success:
                error = f"HTTP {status_code}"

        except httpx.TimeoutException:
            error = "Request timed out"
        except httpx.ConnectError:
            error = "Could not connect to the server"
        except httpx.RequestError as e:
            error = f"{type(e).__name__}: {e}"
        except Exception as e:
            error = f"Unexpected error: {type(e).__name__}"

    # 3. Save result (always runs)
    CheckResult.objects.create(
        monitor=monitor,
        status_code=status_code,
        response_time_ms=response_time_ms,
        is_success=success,
        error_message=error[:255],
    )

    # 4. Update monitor
    process_check_result(monitor.pk, success, error)
        # 5. Push live update (never let this break a check)
    try:
        monitor.refresh_from_db(fields=["current_status", "consecutive_failures"])
        broadcast_monitor_update(monitor, success, status_code, response_time_ms, error)
    except Exception:
        pass

    @shared_task
    def cleanup_old_results():
        cutoff = timezone.now() - timedelta(days=30)
        deleted, _ = CheckResult.objects.filter(checked_at__lt=cutoff).delete()
        return deleted