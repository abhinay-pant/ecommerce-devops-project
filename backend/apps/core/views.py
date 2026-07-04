"""
Health check endpoints used by Kubernetes liveness/readiness probes.
"""
import logging
from django.http import JsonResponse
from django.db import connection, OperationalError
from django.core.cache import cache
from django.views import View

logger = logging.getLogger(__name__)


class HealthCheckView(View):
    """GET /health/ - checks DB + Redis. Used for readinessProbe."""

    def get(self, request, *args, **kwargs):
        health = {"status": "healthy", "database": "ok", "cache": "ok"}
        status_code = 200

        try:
            connection.ensure_connection()
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
        except OperationalError as e:
            logger.error(f"Health check: database unreachable - {e}")
            health["database"] = "unavailable"
            health["status"] = "unhealthy"
            status_code = 503

        try:
            cache.set("health_check_ping", "pong", timeout=5)
            if cache.get("health_check_ping") != "pong":
                raise ValueError("cache mismatch")
        except Exception as e:
            logger.error(f"Health check: cache unreachable - {e}")
            health["cache"] = "unavailable"
            health["status"] = "unhealthy"
            status_code = 503

        return JsonResponse(health, status=status_code)


class ReadinessView(View):
    """GET /ready/ - lightweight process check. Used for livenessProbe."""

    def get(self, request, *args, **kwargs):
        return JsonResponse({"status": "ready"}, status=200)
