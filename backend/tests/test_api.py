import hashlib
import hmac
import json
import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Ensure `backend/` is on sys.path and use an isolated SQLite DB for tests
BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))
os.environ["DATABASE_URL"] = "sqlite:///./test_primax.db"
os.environ["ENABLE_DEMO_AUTH"] = "true"
os.environ["R2_ACCOUNT_ID"] = "test-account"
os.environ["R2_ACCESS_KEY_ID"] = "test-access-key"
os.environ["R2_SECRET_ACCESS_KEY"] = "test-secret-key"
os.environ["R2_BUCKET"] = "primax"

from app.core.config import settings  # noqa: E402
from app.core.database import _normalize_database_url, engine  # noqa: E402
from app.main import app  # noqa: E402

DEMO_HEADERS = {"X-Demo-User": "maya.chen"}


def test_neon_database_url_uses_psycopg_driver():
    from sqlalchemy import create_engine

    url = (
        "postgresql://user:password@ep-example-pooler.neon.tech/neondb"
        "?sslmode=require&channel_binding=require"
    )
    normalized_url = _normalize_database_url(url)
    assert normalized_url == url.replace("postgresql://", "postgresql+psycopg://", 1)

    neon_engine = create_engine(normalized_url)
    try:
        assert neon_engine.dialect.driver == "psycopg"
    finally:
        neon_engine.dispose()


@pytest.fixture(scope="module")
def client():
    db_file = Path("test_primax.db")
    if db_file.exists():
        db_file.unlink()
    with TestClient(app) as c:
        yield c
    engine.dispose()
    if db_file.exists():
        db_file.unlink()


def test_health(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["token"] == "$PRIMAX"


def test_protected_routes_require_authentication(client: TestClient):
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/library").status_code == 401


def test_films_list_and_playback_gate(client: TestClient):
    res = client.get("/api/v1/films")
    assert res.status_code == 200
    films = res.json()
    assert len(films) >= 2

    paid_film = next(f for f in films if f["slug"] == "glass-horizon")
    free_film = next(f for f in films if f["slug"] == "below-the-thermocline")

    # Free film returns signed HLS playback token
    r_free = client.get(f"/api/v1/films/{free_film['id']}/playback")
    assert r_free.status_code == 200
    assert r_free.json()["unlocked"] is True
    assert "token=" in r_free.json()["hls_url"]

    # Paid film returns 402 before purchase
    r_paid = client.get(f"/api/v1/films/{paid_film['id']}/playback")
    assert r_paid.status_code == 402


def test_script_watermarked_preview_and_download_gate(client: TestClient):
    scripts = client.get("/api/v1/scripts").json()
    assert len(scripts) >= 2
    halo = next(s for s in scripts if s["slug"] == "halo-nine-acoustic-ghosts")

    prev = client.get(f"/api/v1/scripts/{halo['id']}/preview")
    assert prev.status_code == 200
    preview = prev.json()
    assert preview["script_id"] == halo["id"]
    assert preview["expires_in_seconds"] == 300
    assert "scripts/halo-nine/preview.pdf" in preview["preview_url"]

    # Unlicensed download must be 403
    dl = client.get(f"/api/v1/scripts/{halo['id']}/download")
    assert dl.status_code == 403


def test_r2_presigned_urls_use_bucket_and_object_key():
    from urllib.parse import urlparse

    from app.services.storage_r2 import create_presigned_download_url, create_presigned_upload_url

    upload_url = create_presigned_upload_url("video/films/test/master.mp4")
    download_url = create_presigned_download_url("scripts/test/full.pdf")

    assert "/primax/video/films/test/master.mp4" in urlparse(upload_url).path
    assert "X-Amz-Signature=" in upload_url
    assert "/primax/scripts/test/full.pdf" in urlparse(download_url).path
    assert "X-Amz-Signature=" in download_url


def test_film_draft_uses_r2_media_prefixes(client: TestClient):
    response = client.post(
        "/api/v1/films",
        headers=DEMO_HEADERS,
        json={
            "title": "R2 Media Prefix Test",
            "synopsis": "A test film upload.",
            "genre": "Drama",
            "runtime_seconds": 60,
            "price_cents": 0,
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data["film"]["thumbnail_r2_key"].startswith("images/films/")
    assert "/primax/video/films/" in data["upload_urls"]["main_video"]
    assert "/primax/video/films/" in data["upload_urls"]["trailer"]
    assert "/primax/images/films/" in data["upload_urls"]["thumbnail"]


def test_film_can_publish_without_trailer(client: TestClient, monkeypatch):
    response = client.post(
        "/api/v1/films",
        headers=DEMO_HEADERS,
        json={
            "title": "Optional Trailer Test",
            "synopsis": "A test film without a trailer.",
            "genre": "Drama",
            "runtime_seconds": 60,
            "price_cents": 0,
        },
    )
    assert response.status_code == 201
    film_id = response.json()["film"]["id"]

    monkeypatch.setattr(
        "app.routers.films.object_exists",
        lambda key: not key.endswith("/trailer.mp4"),
    )
    published = client.post(f"/api/v1/films/{film_id}/publish", headers=DEMO_HEADERS)

    assert published.status_code == 200
    assert published.json()["status"] == "published"


def test_checkout_idempotent_primax_webhook_and_atomic_splits(client: TestClient):
    films = client.get("/api/v1/films").json()
    glass = next(f for f in films if f["slug"] == "glass-horizon")

    # 1. Create checkout session with $PRIMAX provider
    sess = client.post(
        "/api/v1/checkout/session",
        headers=DEMO_HEADERS,
        json={
            "item_type": "film",
            "film_id": glass["id"],
            "provider": "primax",
            "idempotency_key": "idem-glass-horizon-001",
        },
    )
    assert sess.status_code == 201
    data = sess.json()
    assert data["currency"] == "PRIMAX"
    assert data["gross_amount_cents"] == 400
    provider_ref = data["provider_ref"]

    # Replay same idempotency_key returns same purchase_id
    sess_replay = client.post(
        "/api/v1/checkout/session",
        headers=DEMO_HEADERS,
        json={
            "item_type": "film",
            "film_id": glass["id"],
            "provider": "primax",
            "idempotency_key": "idem-glass-horizon-001",
        },
    )
    assert sess_replay.json()["purchase_id"] == data["purchase_id"]

    # 2. Fire $PRIMAX webhook with HMAC signature
    raw = json.dumps({"provider_ref": provider_ref}).encode()
    sig = hmac.new(settings.PRIMAX_WEBHOOK_SECRET.encode(), raw, hashlib.sha256).hexdigest()

    wh = client.post(
        "/api/v1/webhooks/primax",
        content=raw,
        headers={"X-Primax-Signature": sig},
    )
    assert wh.status_code == 200
    assert wh.json()["status"] == "paid"
    assert wh.json()["idempotent_replay"] is False

    # Replay webhook -> must not double-credit
    wh2 = client.post(
        "/api/v1/webhooks/primax",
        content=raw,
        headers={"X-Primax-Signature": sig},
    )
    assert wh2.status_code == 200
    assert wh2.json()["idempotent_replay"] is True

    # 3. Playback is now unlocked!
    pb = client.get(f"/api/v1/films/{glass['id']}/playback")
    assert pb.status_code == 200
    assert pb.json()["unlocked"] is True

    # 4. Dashboard ledger shows exact atomic splits (15% platform = 60, 20% writer = 80, 65% creator = 260)
    dash = client.get("/api/v1/dashboard/overview", headers={"X-Demo-User": "rostova.cinema"})
    assert dash.status_code == 200
    overview = dash.json()
    assert overview["film_unlocks"] == 1
    assert overview["total_revenue_cents"] == 260
    tx = overview["recent_transactions"][0]
    splits = {s["recipient_type"]: s["amount_cents"] for s in tx["splits"]}
    assert splits == {"platform": 60, "writer": 80, "creator": 260}


def test_script_license_and_download_unlock(client: TestClient):
    scripts = client.get("/api/v1/scripts").json()
    halo = next(s for s in scripts if s["slug"] == "halo-nine-acoustic-ghosts")

    sess = client.post(
        "/api/v1/checkout/session",
        headers=DEMO_HEADERS,
        json={
            "item_type": "script_non_exclusive",
            "script_id": halo["id"],
            "provider": "paystack",
            "idempotency_key": "idem-script-halo-001",
        },
    )
    assert sess.status_code == 201
    ref = sess.json()["provider_ref"]

    raw = json.dumps({"data": {"reference": ref}}).encode()
    sig = hmac.new(settings.PAYSTACK_SECRET_KEY.encode(), raw, hashlib.sha512).hexdigest()
    wh = client.post(
        "/api/v1/webhooks/paystack",
        content=raw,
        headers={"X-Paystack-Signature": sig},
    )
    assert wh.status_code == 200
    assert wh.json()["status"] == "paid"

    dl = client.get(f"/api/v1/scripts/{halo['id']}/download")
    assert dl.status_code == 200
    assert "download_url" in dl.json()


def _register(client: TestClient, email: str, username: str, display_name: str, role: str = "viewer"):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "username": username,
            "display_name": display_name,
            "password": "a-secure-test-password",
            "role": role,
        },
    )
    assert response.status_code == 201
    data = response.json()
    return data, {"Authorization": f"Bearer {data['access_token']}"}


def test_script_upload_and_publish_flow(client: TestClient, monkeypatch):
    _, headers = _register(
        client,
        "r2.writer@example.test",
        "r2.writer",
        "R2 Writer",
        role="creator",
    )
    response = client.post(
        "/api/v1/scripts",
        headers=headers,
        json={
            "title": "R2 Upload Test",
            "logline": "A test script upload.",
            "genre": "Drama",
            "format": "short",
            "page_count": 12,
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data["script"]["status"] == "draft"
    assert "/primax/scripts/" in data["upload_urls"]["preview"]
    assert "X-Amz-Signature=" in data["upload_urls"]["full_pdf"]

    monkeypatch.setattr("app.routers.scripts.object_exists", lambda _key: True)
    published = client.post(f"/api/v1/scripts/{data['script']['id']}/publish", headers=headers)
    assert published.status_code == 200
    assert published.json()["status"] == "published"


def test_auth_social_bookmarks_follows_and_comments(client: TestClient):
    session, headers = _register(
        client,
        "viewer.integration@example.test",
        "viewer.integration",
        "Viewer Integration",
    )

    login = client.post(
        "/api/v1/auth/login",
        json={"email": "viewer.integration@example.test", "password": "a-secure-test-password"},
    )
    assert login.status_code == 200
    assert login.json()["user"]["id"] == session["user"]["id"]
    assert client.post(
        "/api/v1/auth/login",
        json={"email": "viewer.integration@example.test", "password": "wrong-password"},
    ).status_code == 401

    films = client.get("/api/v1/films").json()
    film = next(row for row in films if row["slug"] == "glass-horizon")
    creator_id = film["creator_id"]

    assert client.put(f"/api/v1/films/{film['id']}/bookmark", headers=headers).status_code == 204
    assert client.get("/api/v1/me/bookmarks", headers=headers).json() == [film["id"]]
    assert client.delete(f"/api/v1/films/{film['id']}/bookmark", headers=headers).status_code == 204
    assert client.get("/api/v1/me/bookmarks", headers=headers).json() == []

    assert client.put(f"/api/v1/creators/{creator_id}/follow", headers=headers).status_code == 204
    assert client.get("/api/v1/me/follows", headers=headers).json() == [creator_id]
    assert client.delete(f"/api/v1/creators/{creator_id}/follow", headers=headers).status_code == 204
    assert client.get("/api/v1/me/follows", headers=headers).json() == []

    comment = client.post(
        f"/api/v1/films/{film['id']}/comments",
        headers=headers,
        json={"text": "A real screening note from the API."},
    )
    assert comment.status_code == 201
    assert comment.json()["author"] == "Viewer Integration"
    assert client.get(f"/api/v1/films/{film['id']}/comments").json()[0]["text"] == (
        "A real screening note from the API."
    )

    notifications = client.get("/api/v1/notifications", headers=headers)
    assert notifications.status_code == 200
    assert client.post("/api/v1/notifications/read-all", headers=headers).status_code == 204


def test_gift_requires_payment_and_recipient_redemption(client: TestClient):
    _, sender_headers = _register(
        client,
        "gift.sender@example.test",
        "gift.sender",
        "Gift Sender",
        role="creator",
    )
    _, recipient_headers = _register(
        client,
        "gift.recipient@example.test",
        "gift.recipient",
        "Gift Recipient",
    )
    film = next(
        row for row in client.get("/api/v1/films").json() if row["slug"] == "glass-horizon"
    )

    created = client.post(
        "/api/v1/gifts",
        headers=sender_headers,
        json={
            "film_id": film["id"],
            "recipient_email": "gift.recipient@example.test",
            "note": "Enjoy the film.",
            "provider": "primax",
        },
    )
    assert created.status_code == 201
    order = created.json()
    assert order["status"] == "pending"
    assert order["checkout_url"] is None
    assert client.post(
        f"/api/v1/gifts/redeem/{order['id']}",
        headers=recipient_headers,
    ).status_code == 404

    purchase_ref = order["provider_ref"]
    raw = json.dumps({"provider_ref": purchase_ref}).encode()
    sig = hmac.new(settings.PRIMAX_WEBHOOK_SECRET.encode(), raw, hashlib.sha256).hexdigest()
    settled = client.post(
        "/api/v1/webhooks/primax",
        content=raw,
        headers={"X-Primax-Signature": sig},
    )
    assert settled.status_code == 200
    paid_order = client.get("/api/v1/gifts", headers=sender_headers).json()[0]
    assert paid_order["status"] == "paid"
    assert paid_order["redeem_code"]

    code = paid_order["redeem_code"]
    assert client.post(
        f"/api/v1/gifts/redeem/{code}",
        headers=sender_headers,
    ).status_code == 403
    redeemed = client.post(
        f"/api/v1/gifts/redeem/{code}",
        headers=recipient_headers,
    )
    assert redeemed.status_code == 200
    assert redeemed.json()["status"] == "redeemed"

    library = client.get("/api/v1/library", headers=recipient_headers)
    assert film["id"] in {row["id"] for row in library.json()["unlocked_films"]}
    playback = client.get(f"/api/v1/films/{film['id']}/playback", headers=recipient_headers)
    assert playback.status_code == 200
