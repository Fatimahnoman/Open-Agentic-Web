from fastapi.testclient import TestClient

import services
from main import app, _hits


def test_services_and_quote_submission(tmp_path, monkeypatch):
    monkeypatch.setattr(services, "DB_PATH", tmp_path / "test_quotes.db")

    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        assert health.json()["status"] == "healthy"

        catalog = client.get("/api/services")
        assert catalog.status_code == 200
        assert catalog.json()["total"] == 6

        service = catalog.json()["services"][0]
        detail = client.get(f"/api/services/{service['id']}")
        assert detail.status_code == 200
        assert detail.json()["name"] == service["name"]

        response = client.post(
            "/api/quotes",
            json={
                "customer_name": "Test Customer",
                "email": "test@example.com",
                "service_id": service["id"],
                "project_description": "I need a premium website for my new business.",
                "budget": "From $1,800",
                "timeline": "1–2 weeks",
            },
        )
        assert response.status_code == 201
        assert response.json()["status"] == "pending"
        assert response.json()["quote_id"]


def test_quote_rejects_unknown_service(tmp_path, monkeypatch):
    monkeypatch.setattr(services, "DB_PATH", tmp_path / "test_quotes.db")

    with TestClient(app) as client:
        response = client.post(
            "/api/quotes",
            json={
                "customer_name": "Test Customer",
                "email": "test@example.com",
                "service_id": "not-a-real-service",
                "project_description": "I need a website for my business.",
            },
        )
    assert response.status_code == 404


def test_quote_validates_email_and_description(tmp_path, monkeypatch):
    monkeypatch.setattr(services, "DB_PATH", tmp_path / "test_quotes.db")

    with TestClient(app) as client:
        response = client.post(
            "/api/quotes",
            json={
                "customer_name": "Test Customer",
                "email": "not-an-email",
                "service_id": "premium-web-experience",
                "project_description": "short",
            },
        )
    assert response.status_code == 422
def test_quote_rate_limit(tmp_path, monkeypatch):
    monkeypatch.setattr(services, "DB_PATH", tmp_path / "rate_limit.db")
    _hits.clear()

    payload = {
        "customer_name": "Rate Test",
        "email": "rate@example.com",
        "service_id": "premium-web-experience",
        "project_description": "I need a website for my business.",
    }

    with TestClient(app) as client:
        responses = [
            client.post("/api/quotes", json=payload)
            for _ in range(5)
        ]

        assert all(response.status_code == 201 for response in responses)

        blocked = client.post("/api/quotes", json=payload)

        assert blocked.status_code == 429
        assert blocked.json()["detail"]["code"] == "rate_limited"

def test_quote_idempotency(tmp_path, monkeypatch):
    monkeypatch.setattr(services, "DB_PATH", tmp_path / "idempotency.db")
    _hits.clear()

    payload = {
        "customer_name": "Idempotency Test",
        "email": "idempotency@example.com",
        "service_id": "mvp-sprint",
        "project_description": "I need a booking app for my business.",
    }
    headers = {"Idempotency-Key": "test-idempotency-001"}

    with TestClient(app) as client:
        first = client.post("/api/quotes", json=payload, headers=headers)
        retry = client.post("/api/quotes", json=payload, headers=headers)

        changed_payload = {**payload, "email": "changed@example.com"}
        conflict = client.post(
            "/api/quotes", json=changed_payload, headers=headers
        )

    assert first.status_code == 201
    assert retry.status_code == 201
    assert first.json()["quote_id"] == retry.json()["quote_id"]
    assert conflict.status_code == 409


def test_quote_rejects_extra_fields(tmp_path, monkeypatch):
    monkeypatch.setattr(services, "DB_PATH", tmp_path / "extra_fields.db")
    _hits.clear()

    payload = {
        "customer_name": "Validation Test",
        "email": "validation@example.com",
        "service_id": "mvp-sprint",
        "project_description": "I need a booking app for my business.",
        "unexpected_field": "not allowed",
    }

    with TestClient(app) as client:
        response = client.post("/api/quotes", json=payload)

    assert response.status_code == 422
