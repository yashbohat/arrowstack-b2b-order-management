from rest_framework import serializers, viewsets
from users.permissions import IsDistributorAdmin
from .models import AuditLog

class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.CharField(source='actor.email', read_only=True, default='System')

    class Meta:
        model = AuditLog
        fields = ['id', 'actor_email', 'action', 'entity_type', 'entity_id', 'details', 'created_at']

class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.select_related('actor').all()
    serializer_class = AuditLogSerializer
    permission_classes = [IsDistributorAdmin]