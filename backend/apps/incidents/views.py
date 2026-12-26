from rest_framework import generics
from .serializers import IncidentSerializer
from .models import Incident

class IncidentListView(generics.ListAPIView):
    serializer_class = IncidentSerializer

    def get_queryset(self):
        qs = Incident.objects.filter(
            monitor__owner=self.request.user
        ).select_related("monitor")

        status = self.request.query_params.get("status")
        if status in ("OPEN", "RESOLVED"):
            qs = qs.filter(status=status)
        return qs[:100]