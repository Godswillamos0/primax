import base64
from datetime import datetime, timedelta, timezone
import json
from typing import TypedDict

import httpx

from app.core.config import settings


class StreamNotConfiguredError(RuntimeError):
    pass


class StreamApiError(RuntimeError):
    pass


class StreamVideoStatus(TypedDict):
    ready_to_stream: bool
    state: str
    error: str | None


R2_ASSET_PREFIX = "r2:"


def is_stream_configured() -> bool:
    account_id = settings.STREAM_ACCOUNT_ID or settings.R2_ACCOUNT_ID
    return bool(
        account_id
        and account_id != "demo-r2-account"
        and settings.STREAM_API_TOKEN
        and settings.STREAM_CUSTOMER_DOMAIN.strip()
    )


def is_r2_video_asset(video_id: str | None) -> bool:
    return bool(video_id and video_id.startswith(R2_ASSET_PREFIX))


def extract_r2_video_key(video_id: str) -> str:
    return video_id.removeprefix(R2_ASSET_PREFIX)


def _account_id() -> str:
    account_id = settings.STREAM_ACCOUNT_ID or settings.R2_ACCOUNT_ID
    if not account_id or account_id == "demo-r2-account":
        raise StreamNotConfiguredError("Set STREAM_ACCOUNT_ID or R2_ACCOUNT_ID for Cloudflare Stream")
    return account_id


def _api_token() -> str:
    if not settings.STREAM_API_TOKEN:
        raise StreamNotConfiguredError("STREAM_API_TOKEN must be configured for Cloudflare Stream")
    return settings.STREAM_API_TOKEN


def _stream_api_base() -> str:
    return f"https://api.cloudflare.com/client/v4/accounts/{_account_id()}/stream"


def _api_url(path: str) -> str:
    if path.startswith("?"):
        return f"{_stream_api_base()}{path}"
    return f"{_stream_api_base()}/{path.lstrip('/')}"


def _stream_error(response: httpx.Response) -> StreamApiError:
    try:
        body = response.json()
    except ValueError:
        body = {}
    errors = body.get("errors") or []
    detail = "; ".join(item.get("message", "") for item in errors if item.get("message"))
    return StreamApiError(detail or f"Cloudflare Stream request failed ({response.status_code})")


def _api_request(method: str, path: str, **kwargs) -> dict:
    headers = kwargs.pop("headers", {})
    headers["Authorization"] = f"Bearer {_api_token()}"
    try:
        response = httpx.request(method, _api_url(path), headers=headers, timeout=30, **kwargs)
    except httpx.HTTPError as error:
        raise StreamApiError("Could not reach the Cloudflare Stream API") from error

    try:
        body = response.json()
    except ValueError as error:
        raise StreamApiError(f"Cloudflare Stream returned an invalid response ({response.status_code})") from error

    if not response.is_success or not body.get("success", False):
        errors = body.get("errors") or []
        detail = "; ".join(item.get("message", "") for item in errors if item.get("message"))
        raise StreamApiError(detail or f"Cloudflare Stream request failed ({response.status_code})")
    return body


def _metadata_value(value: str) -> str:
    return base64.b64encode(value.encode("utf-8")).decode("ascii")


def create_tus_upload_endpoint(
    upload_length: int,
    name: str,
    max_duration_seconds: int,
    creator_id: str,
) -> tuple[str, str]:
    if upload_length <= 0:
        raise ValueError("Upload-Length must be greater than zero")
    if not 1 <= max_duration_seconds <= 36000:
        raise ValueError("Cloudflare Stream supports maximum video durations up to 36000 seconds")

    expiry = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat().replace("+00:00", "Z")
    allowed_origins = [
        origin.strip()
        for origin in settings.CORS_ORIGINS.split(",")
        if origin.strip()
    ]
    metadata = [
        f"maxDurationSeconds {_metadata_value(str(max_duration_seconds))}",
        f"expiry {_metadata_value(expiry)}",
        "requiresignedurls",
        f"name {_metadata_value(name)}",
        f"allowedorigins {_metadata_value(json.dumps(allowed_origins))}",
    ]
    headers = {
        "Tus-Resumable": "1.0.0",
        "Upload-Length": str(upload_length),
        "Upload-Metadata": ",".join(metadata),
        "Upload-Creator": creator_id,
    }
    request_headers = {"Authorization": f"Bearer {_api_token()}", **headers}
    try:
        response = httpx.post(
            _api_url("?direct_user=true"),
            headers=request_headers,
            timeout=30,
        )
    except httpx.HTTPError as error:
        raise StreamApiError("Could not reach the Cloudflare Stream API") from error
    if not response.is_success:
        raise _stream_error(response)

    location = response.headers.get("Location")
    video_id = response.headers.get("stream-media-id")
    if not location or not video_id:
        raise StreamApiError("Cloudflare Stream did not return an upload URL and video ID")
    return location, video_id


def get_stream_video_status(video_id: str) -> StreamVideoStatus:
    body = _api_request("GET", video_id)
    result = body["result"]
    status = result.get("status") or {}
    return {
        "ready_to_stream": bool(result.get("readyToStream")),
        "state": status.get("state", "unknown"),
        "error": status.get("errorReasonText") or status.get("errorReasonCode"),
    }


def create_signed_playback_token(
    video_asset_id: str,
    expires_in_seconds: int = 3600,
) -> tuple[str, str]:
    customer_domain = settings.STREAM_CUSTOMER_DOMAIN.strip().removeprefix("https://").rstrip("/")
    if not customer_domain:
        raise StreamNotConfiguredError("STREAM_CUSTOMER_DOMAIN must be configured for playback")

    expires_at = int((datetime.now(timezone.utc) + timedelta(seconds=expires_in_seconds)).timestamp())
    body = _api_request("POST", f"{video_asset_id}/token", json={"exp": expires_at})
    token = body["result"].get("token")
    if not token:
        raise StreamApiError("Cloudflare Stream did not return a playback token")

    hls_url = f"https://{customer_domain}/{token}/manifest/video.m3u8"
    return hls_url, token
