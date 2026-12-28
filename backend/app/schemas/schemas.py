from datetime import datetime
from decimal import Decimal
import re
from typing import List, Literal, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field, computed_field, field_validator

from app.core.config import settings
from app.services.storage_r2 import public_image_url, resolve_stored_image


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

    @field_validator("avatar_url", "banner_url", mode="before")
    @classmethod
    def _image_link(cls, value: Optional[str]) -> Optional[str]:
        return resolve_stored_image(value)


class CreatorOut(CreatorSummary):
    """Public creator page: the summary plus the details creators fill in themselves."""

    location: str = ""
    website: str = ""
    x_handle: str = ""
    instagram_handle: str = ""
    specialties: List[str] = Field(default_factory=list)


class MyProfileOut(CreatorOut):
    email: str
    role: str


class ProfileUpdate(BaseModel):
    """Only the fields that are sent are changed."""

    display_name: Optional[str] = Field(default=None, min_length=1, max_length=80)
    username: Optional[str] = Field(default=None, min_length=3, max_length=32, pattern=r"^[a-zA-Z0-9_.-]+$")
    bio: Optional[str] = Field(default=None, max_length=600)
    location: Optional[str] = Field(default=None, max_length=80)
    website: Optional[str] = Field(default=None, max_length=200)
    x_handle: Optional[str] = Field(default=None, max_length=40)
    instagram_handle: Optional[str] = Field(default=None, max_length=40)
    specialties: Optional[List[str]] = Field(default=None, max_length=8)
    # Keys returned by /me/profile/image-upload. An empty string removes the image.
    avatar_key: Optional[str] = Field(default=None, max_length=300)
    banner_key: Optional[str] = Field(default=None, max_length=300)
    role: Optional[Literal["creator"]] = None

    @field_validator("display_name", "bio", "location", "website", mode="before")
    @classmethod
    def _trim(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("website")
    @classmethod
    def _website(cls, value: Optional[str]) -> Optional[str]:
        if not value:
            return value
        if "://" not in value:
            value = f"https://{value}"
        if not re.fullmatch(r"https?://[^\s/@:]+\.[^\s/@:]+(:\d+)?(/\S*)?", value, flags=re.IGNORECASE):
            raise ValueError("Enter a web address such as studio.com")
        return value

    @field_validator("x_handle", "instagram_handle", mode="before")
    @classmethod
    def _handle(cls, value):
        """Accepts @name, name or a pasted profile link, and stores the name."""
        if not isinstance(value, str):
            return value
        name = value.strip()
        name = re.sub(r"^(https?://)?(www\.)?(x|twitter|instagram)\.com/", "", name, flags=re.IGNORECASE)
        name = re.split(r"[/?#]", name)[0].lstrip("@")
        if name and not re.fullmatch(r"[A-Za-z0-9_.]{1,30}", name):
            raise ValueError("Enter a handle such as @studio")
        return name

    @field_validator("specialties")
    @classmethod
    def _specialties(cls, value: Optional[List[str]]) -> Optional[List[str]]:
        if value is None:
            return value
        cleaned = list(dict.fromkeys(item.strip() for item in value if item.strip()))
        if any(len(item) > 40 for item in cleaned):
            raise ValueError("Keep each specialty under 40 characters")
        return cleaned


class ProfileImageUploadIn(BaseModel):
    kind: Literal["avatar", "banner"]
    content_type: Literal["image/jpeg", "image/png", "image/webp"]


class ProfileImageUploadOut(BaseModel):
    key: str
    upload_url: str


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
        return public_image_url(self.thumbnail_r2_key)

    @computed_field
    @property
    def poster_url(self) -> Optional[str]:
        if not self.poster_r2_key:
            return None
        return public_image_url(self.poster_r2_key)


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


class FilmUpdate(BaseModel):
    """Only the fields that are sent are changed. Prices apply to future sales."""

    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    synopsis: Optional[str] = Field(default=None, min_length=1)
    genre: Optional[str] = Field(default=None, min_length=1)
    tools_used: Optional[List[str]] = None
    price_cents: Optional[int] = Field(default=None, ge=0)
    # Hides a published film from the catalog, or brings it back.
    status: Optional[Literal["published", "archived"]] = None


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


class ScriptUpdate(BaseModel):
    """Only the fields that are sent are changed. Prices apply to future licenses."""

    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    logline: Optional[str] = Field(default=None, min_length=1)
    genre: Optional[str] = Field(default=None, min_length=1)
    format: Optional[Literal["short", "feature", "pilot", "spec"]] = None
    # Counted from the PDF, so it can only change while the script is a draft.
    page_count: Optional[int] = Field(default=None, gt=0)
    production_ready: Optional[bool] = None
    price_cents: Optional[int] = Field(default=None, ge=0)
    # Send null to stop offering exclusive rights.
    exclusive_price_cents: Optional[int] = Field(default=None, ge=0)
    allow_rev_share: Optional[bool] = None
    default_rev_share_pct: Optional[Decimal] = Field(default=None, ge=0, le=90)
    status: Optional[Literal["published", "archived"]] = None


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

    @field_validator("avatar_url", mode="before")
    @classmethod
    def _image_link(cls, value: Optional[str]) -> Optional[str]:
        return resolve_stored_image(value)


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
