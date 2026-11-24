from django.conf import settings
from django.db import models

class AuditLog(models.Model):
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='audit_logs'
    )
    action = models.CharField(max_length=100)       # e.g., ORDER_CREATED, STOCK_UPDATED, STATUS_CHANGED
    entity_type = models.CharField(max_length=50)   # e.g., Order, Product, Invoice
    entity_id = models.CharField(max_length=50)
    details = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"[{self.created_at:%Y-%m-%d %H:%M}] {self.action} on {self.entity_type}#{self.entity_id}"