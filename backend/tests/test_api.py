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
os.environ["AUTH_COOKIE_SECURE"] = "false"
os.environ["AUTH_COOKIE_SAMESITE"] = "lax"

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


def test_readiness_checks_database(client: TestClient):
    response = client.get("/ready")
    assert response.status_code == 200
    assert response.json()["status"] == "ready"


def test_readiness_returns_unavailable_when_database_fails(client: TestClient, monkeypatch):
    def fail_connect():
        from sqlalchemy.exc import SQLAlchemyError

        raise SQLAlchemyError("database unavailable")

    monkeypatch.setattr("app.main.engine.connect", fail_connect)

    response = client.get("/ready")

    assert response.status_code == 503
    assert response.json()["detail"] == "Database is unavailable"


def test_protected_routes_require_authentication(client: TestClient):
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/library").status_code == 401


def test_films_list_and_playback_gate(client: TestClient, monkeypatch):
    monkeypatch.setattr("app.routers.films.is_stream_configured", lambda: True)
    monkeypatch.setattr(
        "app.routers.films.create_signed_playback_token",
        lambda video_id, expires_in_seconds: (
            f"https://stream.test/{video_id}/manifest/video.m3u8?token=test",
            "test",
        ),
    )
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


def test_film_image_urls_are_signed_for_r2(client: TestClient, monkeypatch):
    monkeypatch.setattr(
        "app.schemas.schemas.public_image_url",
        lambda key: f"https://r2.test/{key}?signed",
    )

    films = client.get("/api/v1/films").json()
    film = next(row for row in films if row["slug"] == "glass-horizon")

    assert film["poster_url"] == (
        f"https://r2.test/{film['poster_r2_key']}?signed"
    )
    assert film["thumbnail_url"] == (
        f"https://r2.test/{film['thumbnail_r2_key']}?signed"
    )


def test_playback_does_not_fall_back_to_demo_video(client: TestClient, monkeypatch):
    monkeypatch.setattr("app.routers.films.is_stream_configured", lambda: False)
    monkeypatch.setattr("app.routers.films.object_exists", lambda _key: False)

    films = client.get("/api/v1/films").json()
    free_film = next(f for f in films if f["slug"] == "below-the-thermocline")
    response = client.get(f"/api/v1/films/{free_film['id']}/playback")

    assert response.status_code == 503
    assert "R2 video asset is unavailable" in response.json()["detail"]


def test_playback_finds_r2_video_by_film_id(client: TestClient, monkeypatch):
    monkeypatch.setattr("app.routers.films.is_stream_configured", lambda: False)
    films = client.get("/api/v1/films").json()
    free_film = next(f for f in films if f["slug"] == "below-the-thermocline")
    r2_key = f"video/films/{free_film['id']}/master.mp4"
    monkeypatch.setattr("app.routers.films.object_exists", lambda key: key == r2_key)
    monkeypatch.setattr(
        "app.routers.films.create_presigned_download_url",
        lambda key, expires_in: f"https://r2.test/{key}",
    )

    response = client.get(f"/api/v1/films/{free_film['id']}/playback")

    assert response.status_code == 200
    assert response.json()["stream_type"] == "mp4"
    assert response.json()["hls_url"] == f"https://r2.test/{r2_key}"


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
    dl = client.get(f"/api/v1/scripts/{halo['id']}/download", headers=DEMO_HEADERS)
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


def test_stream_tus_upload_endpoint_returns_cloudflare_location(monkeypatch):
    import httpx

    from app.core.config import settings
    from app.services.streaming import create_tus_upload_endpoint

    monkeypatch.setattr(settings, "STREAM_API_TOKEN", "test-stream-token")
    monkeypatch.setattr(settings, "STREAM_ACCOUNT_ID", "test-stream-account")
    response = httpx.Response(
        201,
        headers={
            "Location": "https://upload.videodelivery.net/test-upload",
            "stream-media-id": "test-stream-video-id",
        },
        request=httpx.Request("POST", "https://api.cloudflare.com/"),
    )
    captured = {}

    def mock_post(url, headers, timeout):
        captured.update(url=url, headers=headers, timeout=timeout)
        return response

    monkeypatch.setattr("app.services.streaming.httpx.post", mock_post)
    upload_url, video_id = create_tus_upload_endpoint(
        upload_length=1024,
        name="Test film",
        max_duration_seconds=120,
        creator_id="creator-123",
    )

    assert upload_url == "https://upload.videodelivery.net/test-upload"
    assert video_id == "test-stream-video-id"
    assert captured["url"] == "https://api.cloudflare.com/client/v4/accounts/test-stream-account/stream?direct_user=true"
    assert captured["headers"]["Upload-Length"] == "1024"
    assert "requiresignedurls" in captured["headers"]["Upload-Metadata"]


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
    assert data["film"]["stream_video_id"].startswith("r2:video/films/")
    assert "/primax/video/films/" in data["upload_urls"]["main_video"]
    assert "/primax/video/films/" in data["upload_urls"]["trailer"]
    assert "/primax/images/films/" in data["upload_urls"]["thumbnail"]
    assert "/primax/images/films/" in data["upload_urls"]["poster"]


def test_r2_direct_mp4_publish_and_playback(client: TestClient, monkeypatch):
    draft = client.post(
        "/api/v1/films",
        headers=DEMO_HEADERS,
        json={
            "title": "R2 Direct MP4 Film",
            "synopsis": "Streamed directly from R2 at $0 egress.",
            "genre": "Sci-Fi",
            "runtime_seconds": 90,
            "price_cents": 0,
        },
    )
    assert draft.status_code == 201
    film_id = draft.json()["film"]["id"]

    monkeypatch.setattr("app.routers.films.object_exists", lambda _key: True)
    status_res = client.get(f"/api/v1/films/{film_id}/stream-status", headers=DEMO_HEADERS)
    assert status_res.status_code == 200
    assert status_res.json()["ready_to_stream"] is True

    publish_res = client.post(f"/api/v1/films/{film_id}/publish", headers=DEMO_HEADERS)
    assert publish_res.status_code == 200
    assert publish_res.json()["status"] == "published"

    playback = client.get(f"/api/v1/films/{film_id}/playback")
    assert playback.status_code == 200
    body = playback.json()
    assert body["unlocked"] is True
    assert body["stream_type"] == "mp4"
    assert body["token"] == "r2-direct"
    assert "/primax/video/films/" in body["hls_url"]
    assert "X-Amz-Signature=" in body["hls_url"]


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
        "app.routers.films.create_tus_upload_endpoint",
        lambda **_kwargs: ("https://upload.videodelivery.net/test", "stream-video-id"),
    )
    stream_upload = client.post(
        f"/api/v1/films/{film_id}/stream-upload/main_video",
        headers={
            **DEMO_HEADERS,
            "Tus-Resumable": "1.0.0",
            "Upload-Length": "1024",
            "Upload-Metadata": "filename dGVzdC5tcDQ=",
        },
    )
    assert stream_upload.status_code == 201
    assert stream_upload.headers["Location"] == "https://upload.videodelivery.net/test"

    monkeypatch.setattr("app.routers.films.object_exists", lambda _key: True)
    monkeypatch.setattr(
        "app.routers.films.get_stream_video_status",
        lambda _video_id: {"ready_to_stream": False, "state": "inprogress", "error": None},
    )
    processing = client.post(f"/api/v1/films/{film_id}/publish", headers=DEMO_HEADERS)
    assert processing.status_code == 409

    monkeypatch.setattr(
        "app.routers.films.get_stream_video_status",
        lambda _video_id: {"ready_to_stream": True, "state": "ready", "error": None},
    )
    published = client.post(f"/api/v1/films/{film_id}/publish", headers=DEMO_HEADERS)

    assert published.status_code == 200
    assert published.json()["status"] == "published"


def test_checkout_idempotent_primax_webhook_and_atomic_splits(client: TestClient, monkeypatch):
    monkeypatch.setattr("app.routers.films.is_stream_configured", lambda: True)
    monkeypatch.setattr(
        "app.routers.films.create_signed_playback_token",
        lambda video_id, expires_in_seconds: (
            f"https://stream.test/{video_id}/manifest/video.m3u8?token=test",
            "test",
        ),
    )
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
    pb = client.get(f"/api/v1/films/{glass['id']}/playback", headers=DEMO_HEADERS)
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

    dl = client.get(f"/api/v1/scripts/{halo['id']}/download", headers=DEMO_HEADERS)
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


def test_auth_refresh_rotates_and_logout_revokes(client: TestClient, monkeypatch):
    session, _ = _register(
        client,
        "refresh.integration@example.test",
        "refresh.integration",
        "Refresh Integration",
    )

    refresh_jtis = {}

    def store_refresh(jti: str, user_id: str, _ttl: int):
        refresh_jtis[jti] = user_id

    def refresh_user(jti: str):
        return refresh_jtis.get(jti)

    monkeypatch.setattr("app.routers.auth.session_store.store_refresh", store_refresh)
    monkeypatch.setattr("app.routers.auth.session_store.refresh_user", refresh_user)
    monkeypatch.setattr("app.routers.auth.session_store.revoke_refresh", lambda jti: refresh_jtis.pop(jti, None))

    register_refresh = client.cookies.get("primax_refresh")
    assert register_refresh
    import jwt
    refresh_payload = jwt.decode(
        register_refresh,
        settings.JWT_SECRET,
        algorithms=[settings.JWT_ALGORITHM],
    )
    refresh_jtis[refresh_payload["jti"]] = session["user"]["id"]

    refreshed = client.post("/api/v1/auth/refresh")
    assert refreshed.status_code == 200
    assert refreshed.json()["user"]["id"] == session["user"]["id"]

    logged_out = client.post("/api/v1/auth/logout")
    assert logged_out.status_code == 204
    assert client.get("/api/v1/auth/me").status_code == 401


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


def test_gift_requires_payment_and_recipient_redemption(client: TestClient, monkeypatch):
    monkeypatch.setattr("app.routers.films.is_stream_configured", lambda: True)
    monkeypatch.setattr(
        "app.routers.films.create_signed_playback_token",
        lambda video_id, expires_in_seconds: (
            f"https://stream.test/{video_id}/manifest/video.m3u8?token=test",
            "test",
        ),
    )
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


def test_image_links_are_reused_so_browsers_can_cache_them(client: TestClient):
    first = client.get("/api/v1/films").json()[0]["thumbnail_url"]
    second = client.get("/api/v1/films").json()[0]["thumbnail_url"]
    assert "X-Amz-Signature=" in first
    assert first == second


def test_creator_edits_profile(client: TestClient, monkeypatch):
    session, headers = _register(client, "edit@example.test", "edit.me", "Edit Me")
    user_id = session["user"]["id"]
    assert client.get("/api/v1/me/profile").status_code == 401
    assert "edit.me" not in [c["username"] for c in client.get("/api/v1/creators").json()]

    saved = client.patch(
        "/api/v1/me/profile",
        headers=headers,
        json={
            "display_name": "  Studio Edit ",
            "username": "Studio.Edit",
            "bio": "Director",
            "location": "Lagos",
            "website": "studio.com",
            "x_handle": "https://x.com/studio_edit?s=20",
            "instagram_handle": "@studio.edit",
            "specialties": ["Director", "Director", " Editor "],
            "role": "creator",
        },
    )
    assert saved.status_code == 200
    body = saved.json()
    assert body["display_name"] == "Studio Edit"
    assert body["username"] == "studio.edit"
    assert body["website"] == "https://studio.com"
    assert body["x_handle"] == "studio_edit"
    assert body["instagram_handle"] == "studio.edit"
    assert body["specialties"] == ["Director", "Editor"]
    assert body["role"] == "creator"

    public = client.get("/api/v1/creators/studio.edit").json()
    assert public["location"] == "Lagos"
    assert "email" not in public

    # Fields that are not sent stay as they were, and can be cleared
    partial = client.patch("/api/v1/me/profile", headers=headers, json={"location": ""}).json()
    assert partial["location"] == ""
    assert partial["bio"] == "Director"

    assert client.patch("/api/v1/me/profile", headers=headers, json={"username": "maya.chen"}).status_code == 409
    for bad in ({"website": "javascript:alert(1)"}, {"x_handle": "a b"}, {"role": "admin"}, {"display_name": "  "}):
        assert client.patch("/api/v1/me/profile", headers=headers, json=bad).status_code == 422, bad

    # Images: only this account's own uploads are accepted
    upload = client.post(
        "/api/v1/me/profile/image-upload",
        headers=headers,
        json={"kind": "avatar", "content_type": "image/jpeg"},
    ).json()
    assert upload["key"].startswith(f"images/creators/{user_id}/avatar-")
    monkeypatch.setattr("app.routers.studio.object_exists", lambda _key: False)
    assert client.patch("/api/v1/me/profile", headers=headers, json={"avatar_key": upload["key"]}).status_code == 400
    monkeypatch.setattr("app.routers.studio.object_exists", lambda _key: True)
    foreign = {"avatar_key": "images/creators/someone-else/avatar-1.jpg"}
    assert client.patch("/api/v1/me/profile", headers=headers, json=foreign).status_code == 403
    with_image = client.patch("/api/v1/me/profile", headers=headers, json={"avatar_key": upload["key"]}).json()
    assert upload["key"] in with_image["avatar_url"]
    assert "X-Amz-Signature=" in with_image["avatar_url"]
    assert upload["key"] in client.get("/api/v1/auth/me", headers=headers).json()["avatar_url"]
    assert client.patch("/api/v1/me/profile", headers=headers, json={"avatar_key": ""}).json()["avatar_url"] is None


def test_writer_edits_hides_and_resumes_scripts(client: TestClient, monkeypatch):
    _, owner = _register(client, "own.script@example.test", "own.script", "Owner", role="creator")
    _, other = _register(client, "other.script@example.test", "other.script", "Other", role="creator")
    draft = client.post(
        "/api/v1/scripts",
        headers=owner,
        json={
            "title": "Draft", "logline": "One line.", "genre": "Drama", "format": "short",
            "page_count": 8, "price_cents": 1000, "exclusive_price_cents": 9000,
        },
    ).json()["script"]
    url = f"/api/v1/scripts/{draft['id']}"

    assert client.patch(url, headers=other, json={"title": "Stolen"}).status_code == 403
    assert client.post(f"{url}/upload-urls", headers=other).status_code == 403
    assert client.patch(url, headers=owner, json={"status": "published"}).status_code == 409
    assert client.patch(url, headers=owner, json={"page_count": 9}).json()["page_count"] == 9
    assert set(client.post(f"{url}/upload-urls", headers=owner).json()["upload_urls"]) == {"preview", "full_pdf"}
    assert [s["status"] for s in client.get("/api/v1/me/scripts", headers=owner).json()] == ["draft"]
    assert client.get("/api/v1/me/scripts", headers=other).json() == []

    monkeypatch.setattr("app.routers.scripts.object_exists", lambda _key: True)
    assert client.post(f"{url}/publish", headers=owner).status_code == 200
    assert client.post(f"{url}/upload-urls", headers=owner).status_code == 409
    assert client.patch(url, headers=owner, json={"page_count": 99}).status_code == 409
    edited = client.patch(url, headers=owner, json={"price_cents": 2500, "exclusive_price_cents": None}).json()
    assert (edited["price_cents"], edited["exclusive_price_cents"], edited["title"]) == (2500, None, "Draft")

    listed = lambda: draft["id"] in [s["id"] for s in client.get("/api/v1/scripts").json()]
    buy = {"item_type": "script_non_exclusive", "script_id": draft["id"], "provider": "primax"}
    assert listed()
    client.patch(url, headers=owner, json={"status": "archived"})
    assert not listed()
    assert client.post(
        "/api/v1/checkout/session", headers=other, json={**buy, "idempotency_key": "hidden-script"}
    ).status_code == 404
    client.patch(url, headers=owner, json={"status": "published"})
    assert listed()


def test_hidden_film_still_plays_for_buyers_only(client: TestClient, monkeypatch):
    monkeypatch.setattr("app.routers.films.is_stream_configured", lambda: False)
    monkeypatch.setattr("app.routers.films.object_exists", lambda _key: True)
    _, owner = _register(client, "own.film@example.test", "own.film", "Owner", role="creator")
    _, buyer = _register(client, "buyer@example.test", "buyer", "Buyer")
    film = client.post(
        "/api/v1/films",
        headers=owner,
        json={"title": "Paid", "synopsis": "x", "genre": "Drama", "runtime_seconds": 60, "price_cents": 500},
    ).json()["film"]
    url = f"/api/v1/films/{film['id']}"
    assert client.post(f"{url}/publish", headers=owner).status_code == 200
    ref = client.post(
        "/api/v1/checkout/session",
        headers=buyer,
        json={"item_type": "film", "film_id": film["id"], "provider": "primax", "idempotency_key": "buy-hidden"},
    ).json()["provider_ref"]
    raw = json.dumps({"provider_ref": ref}).encode()
    sig = hmac.new(settings.PRIMAX_WEBHOOK_SECRET.encode(), raw, hashlib.sha256).hexdigest()
    assert client.post("/api/v1/webhooks/primax", content=raw, headers={"X-Primax-Signature": sig}).status_code == 200

    assert client.patch(url, headers=buyer, json={"price_cents": 0}).status_code == 403
    assert client.patch(url, headers=owner, json={"status": "archived", "title": "Hidden"}).json()["title"] == "Hidden"
    assert film["id"] not in [f["id"] for f in client.get("/api/v1/films").json()]
    assert client.get(f"{url}/playback", headers=buyer).status_code == 200
    assert client.get(f"{url}/playback").status_code == 404
    assert film["id"] in [f["id"] for f in client.get("/api/v1/library", headers=buyer).json()["unlocked_films"]]
    # A free film that is hidden must not become playable by link
    client.patch(url, headers=owner, json={"price_cents": 0})
    assert client.get(f"{url}/playback").status_code == 404


def test_library_does_not_show_other_peoples_drafts(client: TestClient):
    _, writer = _register(client, "drafts@example.test", "drafts", "Drafts", role="creator")
    _, viewer = _register(client, "viewer.lib@example.test", "viewer.lib", "Viewer")
    film = client.post(
        "/api/v1/films",
        headers=writer,
        json={"title": "Secret", "synopsis": "x", "genre": "Drama", "runtime_seconds": 60, "price_cents": 0},
    ).json()["film"]
    films = client.get("/api/v1/library", headers=viewer).json()["unlocked_films"]
    assert films and film["id"] not in [f["id"] for f in films]


def test_no_license_can_be_bought_after_exclusive_rights_sell(client: TestClient, monkeypatch):
    monkeypatch.setattr("app.routers.scripts.object_exists", lambda _key: True)
    _, writer = _register(client, "excl.writer@example.test", "excl.writer", "Writer", role="creator")
    _, buyer = _register(client, "excl.buyer@example.test", "excl.buyer", "Buyer")
    script = client.post(
        "/api/v1/scripts",
        headers=writer,
        json={
            "title": "Sole", "logline": "x", "genre": "Drama", "format": "short", "page_count": 5,
            "price_cents": 100, "exclusive_price_cents": 9000,
        },
    ).json()["script"]
    client.post(f"/api/v1/scripts/{script['id']}/publish", headers=writer)

    def buy(kind: str):
        return client.post(
            "/api/v1/checkout/session",
            headers=buyer,
            json={"item_type": kind, "script_id": script["id"], "provider": "primax", "idempotency_key": f"sole-{kind}"},
        )

    raw = json.dumps({"provider_ref": buy("script_exclusive").json()["provider_ref"]}).encode()
    sig = hmac.new(settings.PRIMAX_WEBHOOK_SECRET.encode(), raw, hashlib.sha256).hexdigest()
    client.post("/api/v1/webhooks/primax", content=raw, headers={"X-Primax-Signature": sig})
    assert buy("script_non_exclusive").status_code == 409
