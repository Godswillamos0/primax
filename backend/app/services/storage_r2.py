import hashlib
import hmac
import time

from app.core.config import settings


def create_presigned_upload_url(object_key: str, expires_in: int = 900) -> str:
    """Generate a deterministic HMAC-signed Cloudflare R2 upload URL."""
    expires_at = int(time.time()) + expires_in
    msg = f"PUT:{settings.R2_BUCKET}:{object_key}:{expires_at}".encode()
    sig = hmac.new(settings.R2_SIGNING_SECRET.encode(), msg, hashlib.sha256).hexdigest()
    return f"{settings.R2_PUBLIC_BASE_URL}/upload/{object_key}?expires={expires_at}&sig={sig}"


def create_presigned_download_url(object_key: str, expires_in: int = 300) -> str:
    """Generate a 5-minute presigned Cloudflare R2 download URL for locked PDFs/packs."""
    expires_at = int(time.time()) + expires_in
    msg = f"GET:{settings.R2_BUCKET}:{object_key}:{expires_at}".encode()
    sig = hmac.new(settings.R2_SIGNING_SECRET.encode(), msg, hashlib.sha256).hexdigest()
    return f"{settings.R2_PUBLIC_BASE_URL}/download/{object_key}?expires={expires_at}&sig={sig}"
