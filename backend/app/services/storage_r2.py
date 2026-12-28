from functools import lru_cache
import time
from typing import Optional

from botocore.config import Config
from botocore.exceptions import ClientError
import boto3

from app.core.config import settings


class R2NotConfiguredError(RuntimeError):
    pass


def _client():
    if not settings.R2_ACCESS_KEY_ID or not settings.R2_SECRET_ACCESS_KEY:
        raise R2NotConfiguredError("R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY must be configured")

    endpoint_url = settings.R2_ENDPOINT_URL or (
        f"https://{settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
    )
    return _build_client(endpoint_url, settings.R2_ACCESS_KEY_ID, settings.R2_SECRET_ACCESS_KEY)


@lru_cache(maxsize=2)
def _build_client(endpoint_url: str, access_key_id: str, secret_access_key: str):
    """Building a boto3 client is slow and the client is thread-safe, so one is shared."""
    return boto3.client(
        "s3",
        endpoint_url=endpoint_url,
        aws_access_key_id=access_key_id,
        aws_secret_access_key=secret_access_key,
        region_name="auto",
        config=Config(signature_version="s3v4", s3={"addressing_style": "path"}),
    )


def create_presigned_upload_url(object_key: str, expires_in: int = 900) -> str:
    """Create an S3-compatible presigned PUT URL for a Cloudflare R2 object."""
    return _client().generate_presigned_url(
        "put_object",
        Params={"Bucket": settings.R2_BUCKET, "Key": object_key},
        ExpiresIn=expires_in,
    )


def create_presigned_download_url(object_key: str, expires_in: int = 300) -> str:
    """Create a short-lived S3-compatible presigned GET URL for a private R2 object."""
    return _client().generate_presigned_url(
        "get_object",
        Params={"Bucket": settings.R2_BUCKET, "Key": object_key},
        ExpiresIn=expires_in,
    )


IMAGE_URL_EXPIRES_IN = 24 * 3600
_IMAGE_URL_REUSE_FOR = 12 * 3600
_image_urls: dict[str, tuple[str, float]] = {}


def public_image_url(object_key: str) -> str:
    """
    Link to a catalog or profile image.

    A presigned URL is different every time it is signed, so browsers would download the same
    image again on every catalog refresh. Reusing the link lets their cache work.
    """
    if not settings.R2_ACCESS_KEY_ID or not settings.R2_SECRET_ACCESS_KEY:
        return f"{settings.R2_PUBLIC_BASE_URL.rstrip('/')}/{object_key.lstrip('/')}"

    now = time.time()
    cached = _image_urls.get(object_key)
    if cached and cached[1] > now:
        return cached[0]
    if len(_image_urls) > 5000:
        _image_urls.clear()
    url = create_presigned_download_url(object_key, expires_in=IMAGE_URL_EXPIRES_IN)
    _image_urls[object_key] = (url, now + _IMAGE_URL_REUSE_FOR)
    return url


STORED_IMAGE_PREFIX = "r2:"


def resolve_stored_image(value: Optional[str]) -> Optional[str]:
    """Profile images are saved as `r2:<key>`. Older rows may hold a full URL, which is kept."""
    if value and value.startswith(STORED_IMAGE_PREFIX):
        return public_image_url(value.removeprefix(STORED_IMAGE_PREFIX))
    return value


def object_exists(object_key: str) -> bool:
    try:
        _client().head_object(Bucket=settings.R2_BUCKET, Key=object_key)
    except ClientError as error:
        code = error.response.get("Error", {}).get("Code")
        if code in {"404", "NoSuchKey", "NotFound"}:
            return False
        raise
    return True
