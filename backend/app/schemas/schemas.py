from datetime import datetime
from decimal import Decimal
from typing import List, Literal, Optional
import uuid

from pydantic import BaseModel, ConfigDict, Field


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


class FilmCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    slug: Optional[str] = None
    synopsis: str = Field(min_length=1)
    genre: str
    runtime_seconds: int = Field(gt=0)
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
    expires_in_seconds: int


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


class ScriptDownloadOut(BaseModel):
    script_id: uuid.UUID
    download_url: str
    expires_in_seconds: int
    certificate_url: Optional[str] = None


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
    payment_url: str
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
