from datetime import datetime, timedelta, timezone
import uuid

import jwt

from app.core.config import settings


def create_signed_playback_token(
    video_asset_id: str,
    viewer_id: uuid.UUID,
    expires_in_seconds: int = 3600,
) -> tuple[str, str]:
    """
    Create a short-lived signed HLS playback token (Cloudflare Stream / Mux compatible).
    Returns (hls_url, signed_token).
    """
    now = datetime.now(timezone.utc)
    payload = {
        "sub": video_asset_id,
        "viewer_id": str(viewer_id),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(seconds=expires_in_seconds)).timestamp()),
    }
    token = jwt.encode(payload, settings.STREAM_SIGNING_SECRET, algorithm="HS256")
    hls_url = f"https://stream.primax.studio/{video_asset_id}/manifest/video.m3u8?token={token}"
    return hls_url, token
