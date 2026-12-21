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

from app.core.config import settings  # noqa: E402
from app.core.database import engine  # noqa: E402
from app.main import app  # noqa: E402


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
    assert "PRIMAX PREVIEW" in prev.text
    assert "@maya.chen" in prev.text

    # Unlicensed download must be 403
    dl = client.get(f"/api/v1/scripts/{halo['id']}/download")
    assert dl.status_code == 403


def test_checkout_idempotent_primax_webhook_and_atomic_splits(client: TestClient):
    films = client.get("/api/v1/films").json()
    glass = next(f for f in films if f["slug"] == "glass-horizon")

    # 1. Create checkout session with $PRIMAX provider
    sess = client.post(
        "/api/v1/checkout/session",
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
