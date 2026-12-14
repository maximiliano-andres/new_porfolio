"""In-memory MetricsRecorder adapter: thread-safe, bounded cardinality, zero PII, Prometheus + JSON output."""
from __future__ import annotations

import threading
import time
from collections import defaultdict, deque

LATENCY_BUCKETS = (0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0)
MAX_LATENCY_SAMPLES = 1000
ALLOWED_METHODS = frozenset({"GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"})
ALLOWED_ROUTES = frozenset({"/api/status", "/api/contact", "/api/metrics", "/api/other", "/static"})
ALLOWED_CONTACT_OUTCOMES = frozenset({
    "stored",
    "honeypot",
    "rate_limited",
    "global_rate_limited",
    "storage_full",
    "storage_error",
})


def normalize_route(path: str) -> str:
    """Maps arbitrary request paths into a small fixed set of labels to prevent cardinality explosion."""
    clean = path.rstrip("/") or "/"
    if clean in ("/api/status", "/api/contact", "/api/metrics"):
        return clean
    if clean == "/api" or clean.startswith("/api/"):
        return "/api/other"
    return "/static"


class InMemoryMetricsRecorder:
    """Tracks real HTTP consumption, latency histograms and contact outcomes in bounded memory."""

    def __init__(self, *, clock=time.monotonic):
        self._clock = clock
        self._started_at = clock()
        self._lock = threading.Lock()
        # (method, route, status_code) -> count
        self._requests: dict[tuple[str, str, int], int] = defaultdict(int)
        # route -> [bucket_counts..., +Inf], sum_s, count
        self._hist_buckets: dict[str, list[int]] = {}
        self._hist_sum: dict[str, float] = defaultdict(float)
        self._hist_count: dict[str, int] = defaultdict(int)
        # bounded recent latency samples (seconds) per route for exact p95/avg/max JSON stats
        self._samples: dict[str, deque[float]] = {}
        # outcome -> count
        self._contact_events: dict[str, int] = defaultdict(int)

    def record_request(self, method: str, route: str, status: int, duration_s: float) -> None:
        m = method.upper() if method.upper() in ALLOWED_METHODS else "OTHER"
        r = route if route in ALLOWED_ROUTES else normalize_route(route)
        dur = max(0.0, float(duration_s))
        with self._lock:
            self._requests[(m, r, int(status))] += 1
            buckets = self._hist_buckets.get(r)
            if buckets is None:
                buckets = [0] * (len(LATENCY_BUCKETS) + 1)
                self._hist_buckets[r] = buckets
            for idx, le in enumerate(LATENCY_BUCKETS):
                if dur <= le:
                    buckets[idx] += 1
            buckets[-1] += 1  # +Inf
            self._hist_sum[r] += dur
            self._hist_count[r] += 1
            buf = self._samples.get(r)
            if buf is None:
                buf = deque(maxlen=MAX_LATENCY_SAMPLES)
                self._samples[r] = buf
            buf.append(dur)

    def record_contact_event(self, outcome: str) -> None:
        key = outcome if outcome in ALLOWED_CONTACT_OUTCOMES else "other"
        with self._lock:
            self._contact_events[key] += 1

    def snapshot(self) -> dict:
        with self._lock:
            uptime_s = round(max(0.0, self._clock() - self._started_at), 2)
            requests_copy = dict(self._requests)
            hist_sum_copy = dict(self._hist_sum)
            hist_count_copy = dict(self._hist_count)
            samples_copy = {route: list(buf) for route, buf in self._samples.items()}
            contact_copy = dict(self._contact_events)

        total_requests = sum(requests_copy.values())
        by_status_class: dict[str, int] = defaultdict(int)
        by_route: dict[str, dict] = {}
        for (_method, route, status), count in requests_copy.items():
            cls = f"{status // 100}xx"
            by_status_class[cls] += count
            entry = by_route.setdefault(route, {"requests": 0, "errors": 0, "rate_limited": 0})
            entry["requests"] += count
            if status >= 500:
                entry["errors"] += count
            if status == 429:
                entry["rate_limited"] += count

        for route, entry in by_route.items():
            samples = sorted(samples_copy.get(route, ()))
            if samples:
                p95_idx = min(len(samples) - 1, int(len(samples) * 0.95))
                entry["avg_ms"] = round((hist_sum_copy[route] / hist_count_copy[route]) * 1000, 2)
                entry["p95_ms"] = round(samples[p95_idx] * 1000, 2)
                entry["max_ms"] = round(samples[-1] * 1000, 2)

        return {
            "uptime_seconds": uptime_s,
            "requests_total": total_requests,
            "status_classes": dict(sorted(by_status_class.items())),
            "routes": dict(sorted(by_route.items())),
            "contact_events": dict(sorted(contact_copy.items())),
        }

    def render_prometheus(self) -> str:
        with self._lock:
            uptime_s = max(0.0, self._clock() - self._started_at)
            requests_copy = dict(self._requests)
            hist_buckets_copy = {route: list(buckets) for route, buckets in self._hist_buckets.items()}
            hist_sum_copy = dict(self._hist_sum)
            hist_count_copy = dict(self._hist_count)
            contact_copy = dict(self._contact_events)

        lines = [
            "# HELP portfolio_uptime_seconds Process uptime in seconds.",
            "# TYPE portfolio_uptime_seconds gauge",
            f"portfolio_uptime_seconds {uptime_s:.3f}",
            "# HELP portfolio_http_requests_total Total HTTP requests handled by method, route and status code.",
            "# TYPE portfolio_http_requests_total counter",
        ]
        for (method, route, status), count in sorted(requests_copy.items()):
            lines.append(
                f'portfolio_http_requests_total{{method="{method}",route="{route}",status="{status}"}} {count}'
            )

        lines.extend([
            "# HELP portfolio_http_request_duration_seconds HTTP request latency in seconds.",
            "# TYPE portfolio_http_request_duration_seconds histogram",
        ])
        for route in sorted(hist_buckets_copy):
            buckets = hist_buckets_copy[route]
            for idx, le in enumerate(LATENCY_BUCKETS):
                lines.append(
                    f'portfolio_http_request_duration_seconds_bucket{{route="{route}",le="{le}"}} {buckets[idx]}'
                )
            lines.append(
                f'portfolio_http_request_duration_seconds_bucket{{route="{route}",le="+Inf"}} {buckets[-1]}'
            )
            lines.append(
                f'portfolio_http_request_duration_seconds_sum{{route="{route}"}} {hist_sum_copy[route]:.6f}'
            )
            lines.append(
                f'portfolio_http_request_duration_seconds_count{{route="{route}"}} {hist_count_copy[route]}'
            )

        lines.extend([
            "# HELP portfolio_contact_events_total Contact submission pipeline outcomes (zero PII).",
            "# TYPE portfolio_contact_events_total counter",
        ])
        for outcome, count in sorted(contact_copy.items()):
            lines.append(f'portfolio_contact_events_total{{outcome="{outcome}"}} {count}')

        return "\n".join(lines) + "\n"
