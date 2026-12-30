from rest_framework import viewsets
from .models import Monitor, CheckResult
from .serializers import MonitorSerializer
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response
from datetime import timedelta
from django.db.models import Avg, Count, Q, Min, Max
from django.utils import timezone
from apps.incidents.serializers import IncidentSerializer
from django.conf import settings
from django.core.cache import cache
from django.db.models.functions import TruncHour


class MonitorViewSet(viewsets.ModelViewSet):
    serializer_class = MonitorSerializer

    def get_queryset(self):
        return Monitor.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=['post'])
    def pause(self, request, pk=None):
        monitor = self.get_object()
        monitor.is_paused = True
        monitor.save(update_fields=['is_paused'])
        return Response({'status': 'monitor paused'})

    @action(detail=True, methods=['post'])
    def resume(self, request, pk=None):
        monitor = self.get_object()
        monitor.is_paused = False
        monitor.save(update_fields=['is_paused'])
        return Response({'status': 'monitor resumed'})

    @action(detail=False, methods=['get'])
    def overview(self, request):
        since = timezone.now() - timedelta(hours=24)
        monitors = self.get_queryset()  # only this user's monitors
        recent = CheckResult.objects.filter(monitor__in=monitors, checked_at__gte=since)

        counts = {'total': Count('id'), 'ok': Count('id', filter=Q(is_success=True))}

        def percent(row):
            if not row or not row['total']:
                return None
            return round(row['ok'] / row['total'] * 100, 2)

        totals = recent.aggregate(
            **counts,
            avg_ms=Avg('response_time_ms'),
            min_ms=Min('response_time_ms'),
            max_ms=Max('response_time_ms'),
        )
        # order_by() removes the default ordering, which would break the grouping
        per_monitor = {
            row['monitor_id']: row
            for row in recent.values('monitor_id').annotate(**counts).order_by()
        }

        items = []
        for monitor in monitors:
            last = list(monitor.results.values(
                'response_time_ms', 'is_success', 'status_code', 'error_message'
            )[:30])  # newest first
            items.append({
                'id': monitor.id,
                'uptime_percent': percent(per_monitor.get(monitor.id)),
                'latest': last[0] if last else None,
                'sparkline': last[::-1],  # oldest first, for drawing
            })

        return Response({
            'uptime_percent': percent(totals),
            'avg_ms': None if totals['avg_ms'] is None else round(totals['avg_ms']),
            'min_ms': totals['min_ms'],
            'max_ms': totals['max_ms'],
            'monitors': items,
        })

    @action(detail=True, methods=['get'])
    def stats(self, request, pk=None):
        monitor = self.get_object()

        try:
            hours = int(request.query_params.get('hours', 24))
        except ValueError:
            hours = 24
        hours = max(1, min(hours, 24 * 30))  # Limit to between 1 hour to 30 days

        since_time = timezone.now() - timedelta(hours=hours)

        cache_key = f"stats_{monitor.id}_{hours}"
        cached = cache.get(cache_key)

        if cached is not None:
            return Response(cached)

        data = CheckResult.objects.filter(
            monitor=monitor, checked_at__gte=since_time).aggregate(
                total=Count('id'),
                failed=Count('id', filter=Q(is_success=False)),
                avg_ms=Avg('response_time_ms'),
                min_ms=Min('response_time_ms'),
                max_ms=Max('response_time_ms'),
            )
        total = data['total']
        uptime= round((total - data['failed']) / total * 100, 2) if total else None

        result = {
            'monitor_id': monitor.id,
            'period_hours': hours,
            'total_checks': total,
            'failed_checks': data['failed'],
            'uptime_percent': uptime,
            'avg_response_time_ms': round(data["avg_ms"]) if data["avg_ms"] else None,
            'min_response_time_ms': data['min_ms'],
            'max_response_time_ms': data['max_ms'],
        }
        cache.set(cache_key, result, settings.STATS_CACHE_SECONDS)
        return Response(result)
    

    @action(detail=True, methods=['get'])
    def incidents(self, request, pk=None):
        monitor = self.get_object()
        qs = monitor.incidents.all()[:50]
        return Response(IncidentSerializer(qs, many=True).data)

    @action(detail=True, methods=["get"])
    def results(self, request, pk=None):
        monitor = self.get_object()  # ownership check

        try:
            hours = int(request.query_params.get("hours", 24))
        except ValueError:
            hours = 24
        hours = max(1, min(hours, 24 * 30))

        since = timezone.now() - timedelta(hours=hours)
        qs = CheckResult.objects.filter(monitor=monitor, checked_at__gte=since)

        if hours <= 24:
            # Raw checks, newest 500, returned oldest first
            rows = list(
                qs.order_by("-checked_at").values(
                    "checked_at", "response_time_ms", "is_success"
                )[:500]
            )
            rows.reverse()
            data = [
                {
                    "t": r["checked_at"],
                    "response_time_ms": r["response_time_ms"],
                    "is_success": r["is_success"],
                }
                for r in rows
            ]
        else:
            # Long ranges: one averaged point per hour (done in PostgreSQL)
            buckets = (
                qs.annotate(bucket=TruncHour("checked_at"))
                .values("bucket")
                .annotate(
                    avg_ms=Avg("response_time_ms"),
                    failed=Count("id", filter=Q(is_success=False)),
                )
                .order_by("bucket")
            )
            data = [
                {
                    "t": b["bucket"],
                    "response_time_ms": round(b["avg_ms"]) if b["avg_ms"] else None,
                    "is_success": b["failed"] == 0,
                }
                for b in buckets
            ]

        return Response(data)