from fastapi.testclient import TestClient
from pathlib import Path

from app.main import app
from app.services import user_state


def test_health() -> None:
    client = TestClient(app)

    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_login_and_protected_video_route() -> None:
    client = TestClient(app)
    failed = client.post("/api/auth/login", json={"username": "admin", "password": "bad"})
    assert failed.status_code == 401

    login = client.post("/api/auth/login", json={"username": "admin", "password": "123456"})
    assert login.status_code == 200
    token = login.json()["access_token"]

    protected = client.post(
        "/api/videos/resolve",
        json={"url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"},
    )
    assert protected.status_code == 401
    assert token


def test_user_state_persists_vocabulary_and_library(tmp_path, monkeypatch) -> None:
    monkeypatch.setattr(user_state, "STATE_PATH", Path(tmp_path) / "user-state.json")
    client = TestClient(app)
    token = client.post(
        "/api/auth/login",
        json={"username": "admin", "password": "123456"},
    ).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    vocabulary = {
        "words": [{
            "id": "hello-1",
            "word": "hello",
            "category": "生活",
            "context": "hello world",
            "addedAt": "2026-06-19T00:00:00.000Z",
            "nextReviewAt": "2026-06-19T00:00:00.000Z",
            "intervalDays": 0,
            "repetitions": 0,
            "mastery": 0,
        }],
        "categories": ["生活"],
        "plan": {"dailyNew": 5, "dailyReview": 10, "durationDays": 30},
    }
    library = {
        "resources": [{
            "videoId": "abc123",
            "url": "https://www.youtube.com/watch?v=abc123",
            "title": "Saved lesson",
            "source": "My YouTube",
        }],
        "folders": [{"id": "folder-1", "name": "Daily", "createdAt": "2026-06-19T00:00:00.000Z"}],
    }

    assert client.put("/api/user-state/vocabulary", json=vocabulary, headers=headers).status_code == 200
    assert client.put("/api/user-state/library", json=library, headers=headers).status_code == 200

    saved = client.get("/api/user-state", headers=headers).json()
    assert saved["vocabulary"] == vocabulary
    assert saved["library"] == library
