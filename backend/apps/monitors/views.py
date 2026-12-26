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