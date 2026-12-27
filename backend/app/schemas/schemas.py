from datetime import datetime
from decimal import Decimal
from typing import List, Literal, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, computed_field

from app.core.config import settings
from app.services.storage_r2 import create_presigned_download_url


def _film_image_url(object_key: str) -> str:
    if settings.R2_ACCESS_KEY_ID and settings.R2_SECRET_ACCESS_KEY:
        return create_presigned_download_url(object_key, expires_in=3600)
    return f"{settings.R2_PUBLIC_BASE_URL.rstrip('/')}/{object_key.lstrip('/')}"


class CreatorSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    username: str
    display_name: str
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    banner_url: Optional[str] = None
    is_verified: bool
    payout_provider: Optional[str] = None


class FilmOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    creator_id: uuid.UUID
    source_script_id: Optional[uuid.UUID] = None
    title: str
    slug: str
    synopsis: str
    genre: str
    runtime_seconds: int
    tools_used: List[str]
    stream_video_id: Optional[str] = None
    trailer_video_id: Optional[str] = None
    thumbnail_r2_key: str
    poster_r2_key: Optional[str] = None
    pack_r2_key: Optional[str] = None
    price_cents: int
    pack_price_cents: Optional[int] = None
    writer_rev_share_pct: Decimal
    is_featured: bool
    status: str
    published_at: Optional[datetime] = None
    creator: Optional[CreatorSummary] = None

    @computed_field
    @property
    def thumbnail_url(self) -> str:
        return _film_image_url(self.thumbnail_r2_key)

    @computed_field
    @property
    def poster_url(self) -> Optional[str]:
        if not self.poster_r2_key:
            return None
        return _film_image_url(self.poster_r2_key)


class FilmCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    slug: Optional[str] = None
    synopsis: str = Field(min_length=1)
    genre: str
    runtime_seconds: int = Field(gt=0, le=36000)
    tools_used: List[str] = Field(default_factory=list)
    source_script_id: Optional[uuid.UUID] = None
    price_cents: int = Field(default=0, ge=0)
    pack_price_cents: Optional[int] = Field(default=None, ge=0)
    thumbnail_r2_key: Optional[str] = None
    poster_r2_key: Optional[str] = None


class FilmUploadUrlsOut(BaseModel):
    film: FilmOut
    upload_urls: dict[str, str]


class PlaybackTokenOut(BaseModel):
    film_id: uuid.UUID
    unlocked: bool
    hls_url: str
    token: str
    stream_type: Literal["hls", "mp4"] = "hls"
    expires_in_seconds: int


class StreamStatusOut(BaseModel):
    ready_to_stream: bool
    state: str
    error: Optional[str] = None


class ScriptOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    writer_id: uuid.UUID
    title: str
    slug: str
    logline: str
    genre: str
    format: str
    page_count: int
    production_ready: bool
    price_cents: int
    exclusive_price_cents: Optional[int] = None
    allow_rev_share: bool
    default_rev_share_pct: Decimal
    is_exclusively_sold: bool
    status: str
    created_at: datetime
    writer: Optional[CreatorSummary] = None

    @computed_field
    @property
    def preview_url(self) -> str:
        return f"{settings.API_V1_PREFIX}/scripts/{self.id}/preview"


class ScriptCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    slug: Optional[str] = None
    logline: str = Field(min_length=1)
    genre: str
    format: Literal["short", "feature", "pilot", "spec"]
    page_count: int = Field(gt=0)
    production_ready: bool = False
    price_cents: int = Field(default=0, ge=0)
    exclusive_price_cents: Optional[int] = Field(default=None, ge=0)
    allow_rev_share: bool = False
    default_rev_share_pct: Decimal = Field(default=Decimal("0.00"), ge=0, le=90)


class ScriptUploadUrlsOut(BaseModel):
    script: ScriptOut
    upload_urls: dict[str, str]


class ScriptDownloadOut(BaseModel):
    script_id: uuid.UUID
    download_url: str
    expires_in_seconds: int
    certificate_url: Optional[str] = None


class ScriptPreviewOut(BaseModel):
    script_id: uuid.UUID
    preview_url: str
    expires_in_seconds: int


class MediaDownloadOut(BaseModel):
    download_url: str
    expires_in_seconds: int


class CheckoutSessionIn(BaseModel):
    item_type: Literal["film", "pack", "script_non_exclusive", "script_exclusive"]
    film_id: Optional[uuid.UUID] = None
    script_id: Optional[uuid.UUID] = None
    provider: Literal["paystack", "stripe", "primax"] = "paystack"
    idempotency_key: str = Field(min_length=6, max_length=128)


class CheckoutSessionOut(BaseModel):
    purchase_id: uuid.UUID
    provider: str
    provider_ref: str
    currency: str
    gross_amount_cents: int
    payment_url: Optional[str] = None
    status: str


class WebhookAckOut(BaseModel):
    ok: bool
    purchase_id: uuid.UUID
    status: str
    idempotent_replay: bool = False


class PayoutSplitOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    recipient_type: str
    recipient_id: Optional[uuid.UUID] = None
    amount_cents: int
    percentage: Decimal
    status: str


class TransactionOut(BaseModel):
    purchase_id: uuid.UUID
    item_type: str
    currency: str
    gross_amount_cents: int
    provider: str
    status: str
    paid_at: Optional[datetime] = None
    splits: List[PayoutSplitOut]


class DashboardOverviewOut(BaseModel):
    total_revenue_cents: int
    film_unlocks: int
    script_licenses: int
    available_balance_cents: int
    recent_transactions: List[TransactionOut]


class LibraryOut(BaseModel):
    unlocked_films: List[FilmOut]
    licensed_scripts: List[ScriptOut]
    production_packs: List[FilmOut]


class AuthRegisterIn(BaseModel):
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    username: str = Field(min_length=3, max_length=32, pattern=r"^[a-zA-Z0-9_.-]+$")
    display_name: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=10, max_length=128)
    role: Literal["viewer", "creator"] = "viewer"


class AuthLoginIn(BaseModel):
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=1, max_length=128)


class AuthUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    username: str
    display_name: str
    role: str
    avatar_url: Optional[str] = None


class AuthSessionOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: AuthUserOut


class FilmCommentCreate(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


class FilmCommentOut(BaseModel):
    id: uuid.UUID
    author: str
    username: str
    text: str
    created_at: datetime


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    body: str
    kind: str
    is_read: bool
    created_at: datetime


class GiftCreateIn(BaseModel):
    film_id: uuid.UUID
    recipient_email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    note: str = Field(default="", max_length=500)
    delivery_at: Optional[datetime] = None
    provider: Literal["paystack", "stripe", "primax"] = "paystack"


class GiftOrderOut(BaseModel):
    id: uuid.UUID
    film_id: uuid.UUID
    film_title: str
    purchase_id: uuid.UUID
    provider_ref: str
    recipient_email: str
    note: str
    delivery_at: Optional[datetime]
    status: str
    checkout_url: Optional[str] = None
    redeem_code: Optional[str] = None
    created_at: datetime
