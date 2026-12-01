"""Integration tests for GET /api/metrics (Prometheus + JSON, auth token, real counters and zero PII)."""
from tests.conftest import VALID


def test_metrics_prometheus_default_and_headers(client):
    client.get("/api/status")
    r = client.get("/api/metrics")
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/plain; version=0.0.4")
    assert r.headers["cache-control"] == "no-store"
    assert "content-security-policy" in r.headers
    assert 'portfolio_http_requests_total{method="GET",route="/api/status",status="200"} 1' in r.text


def test_metrics_json_tracks_real_consumption_and_contains_no_pii(client):
    client.get("/api/status")
    # 1 stored + 1 honeypot + 4 more stored + 1 rate-limited (429)
    assert client.post("/api/contact", json=VALID).status_code == 200
    assert client.post("/api/contact", json={**VALID, "website": "bot.example"}).status_code == 200
    for _ in range(3):
        assert client.post("/api/contact", json=VALID).status_code == 200
    assert client.post("/api/contact", json=VALID).status_code == 429

    # JSON via query param
    r = client.get("/api/metrics?format=json")
    assert r.status_code == 200
    data = r.json()
    assert data["routes"]["/api/status"]["requests"] == 1
    assert data["routes"]["/api/contact"]["requests"] == 6
    assert data["routes"]["/api/contact"]["rate_limited"] == 1
    assert data["contact_events"]["stored"] == 4
    assert data["contact_events"]["honeypot"] == 1
    assert data["contact_events"]["rate_limited"] == 1

    # Zero PII in both JSON and Prometheus outputs
    prom_text = client.get("/api/metrics").text
    for body in (r.text, prom_text):
        assert VALID["email"] not in body
        assert VALID["name"] not in body
        assert VALID["message"] not in body


def test_metrics_json_via_accept_header(client):
    r = client.get("/api/metrics", headers={"Accept": "application/json"})
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("application/json")
    assert "requests_total" in r.json()


def test_metrics_bearer_token_protection(make_client):
    client = make_client(metrics_token="super-secret-token")
    r_unauth = client.get("/api/metrics")
    assert r_unauth.status_code == 401
    assert r_unauth.headers["www-authenticate"] == "Bearer"

    r_wrong = client.get("/api/metrics", headers={"Authorization": "Bearer wrong"})
    assert r_wrong.status_code == 401

    r_ok = client.get("/api/metrics?format=json", headers={"Authorization": "Bearer super-secret-token"})
    assert r_ok.status_code == 200
    assert "uptime_seconds" in r_ok.json()


def test_metrics_rejects_post_with_405(client):
    r = client.post("/api/metrics")
    assert r.status_code == 405
    assert r.headers["allow"] == "GET, HEAD"
