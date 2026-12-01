"""Unit tests for InMemoryMetricsRecorder: counters, latency histograms, bounded cardinality and Prometheus format."""
from app.adapters.outbound.memory_metrics import InMemoryMetricsRecorder, normalize_route


def test_normalize_route_bounds_cardinality():
    assert normalize_route("/api/status") == "/api/status"
    assert normalize_route("/api/status/") == "/api/status"
    assert normalize_route("/api/contact") == "/api/contact"
    assert normalize_route("/api/metrics") == "/api/metrics"
    assert normalize_route("/api/does-not-exist/12345") == "/api/other"
    assert normalize_route("/api") == "/api/other"
    assert normalize_route("/assets/index-abc.js") == "/static"
    assert normalize_route("/anything-else") == "/static"


def test_recorder_snapshot_and_prometheus_format():
    now = [100.0]
    rec = InMemoryMetricsRecorder(clock=lambda: now[0])
    now[0] = 112.5

    rec.record_request("GET", "/api/status", 200, 0.004)
    rec.record_request("POST", "/api/contact", 200, 0.020)
    rec.record_request("POST", "/api/contact", 429, 0.002)
    rec.record_request("POST", "/api/contact", 500, 0.150)
    rec.record_contact_event("stored")
    rec.record_contact_event("rate_limited")

    snap = rec.snapshot()
    assert snap["uptime_seconds"] == 12.5
    assert snap["requests_total"] == 4
    assert snap["status_classes"] == {"2xx": 2, "4xx": 1, "5xx": 1}
    assert snap["routes"]["/api/contact"]["requests"] == 3
    assert snap["routes"]["/api/contact"]["errors"] == 1
    assert snap["routes"]["/api/contact"]["rate_limited"] == 1
    assert snap["routes"]["/api/contact"]["max_ms"] == 150.0
    assert snap["contact_events"] == {"rate_limited": 1, "stored": 1}

    prom = rec.render_prometheus()
    assert "portfolio_uptime_seconds 12.500" in prom
    assert 'portfolio_http_requests_total{method="GET",route="/api/status",status="200"} 1' in prom
    assert 'portfolio_http_requests_total{method="POST",route="/api/contact",status="429"} 1' in prom
    assert 'portfolio_http_request_duration_seconds_count{route="/api/contact"} 3' in prom
    assert 'portfolio_contact_events_total{outcome="stored"} 1' in prom
    assert 'portfolio_contact_events_total{outcome="rate_limited"} 1' in prom
