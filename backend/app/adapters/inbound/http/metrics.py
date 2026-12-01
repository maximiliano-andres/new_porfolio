"""Pure ASGI middleware that records HTTP request counts and latencies without BaseHTTPMiddleware overhead."""
from __future__ import annotations

import time

from app.adapters.outbound.memory_metrics import normalize_route
from app.domain.ports import MetricsRecorder


class MetricsMiddleware:
    def __init__(self, app, *, metrics: MetricsRecorder):
        self.app = app
        self.metrics = metrics

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        started = time.perf_counter()
        status_code = 500
        method = scope.get("method", "GET")
        route = normalize_route(scope.get("path", "/"))

        async def send_with_status(message):
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = message["status"]
            await send(message)

        try:
            await self.app(scope, receive, send_with_status)
        finally:
            self.metrics.record_request(method, route, status_code, time.perf_counter() - started)
