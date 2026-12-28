from datetime import datetime, timezone
from decimal import Decimal
from typing import List, Optional
import uuid

from sqlalchemy import (
    JSON,
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


# Portable TEXT[] on PostgreSQL, JSON list on SQLite
StringArray = ARRAY(Text).with_variant(JSON, "sqlite")


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('viewer', 'creator', 'admin')", name="ck_users_role"),
        CheckConstraint(
            "payout_provider IS NULL OR payout_provider IN ('paystack', 'stripe', 'primax')",
            name="ck_users_payout_provider",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    username: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    display_name: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(Text, nullable=False, default="viewer")
    bio: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    avatar_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    banner_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    payout_provider: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    payout_acct_id: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    scripts: Mapped[List["Script"]] = relationship("Script", back_populates="writer", cascade="all, delete-orphan")
    films: Mapped[List["Film"]] = relationship("Film", back_populates="creator", cascade="all, delete-orphan")
    profile: Mapped[Optional["CreatorProfile"]] = relationship(
        "CreatorProfile", uselist=False, cascade="all, delete-orphan"
    )


class CreatorProfile(Base):
    """
    Extra details on a creator page. Kept in its own table so that existing databases pick it up
    on the next start without altering `users`.
    """

    __tablename__ = "creator_profiles"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    location: Mapped[str] = mapped_column(Text, nullable=False, default="")
    website: Mapped[str] = mapped_column(Text, nullable=False, default="")
    x_handle: Mapped[str] = mapped_column(Text, nullable=False, default="")
    instagram_handle: Mapped[str] = mapped_column(Text, nullable=False, default="")
    specialties: Mapped[List[str]] = mapped_column(StringArray, nullable=False, default=list)


class AuthCredential(Base):
    __tablename__ = "auth_credentials"

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)


class Script(Base):
    __tablename__ = "scripts"
    __table_args__ = (
        CheckConstraint("format IN ('short', 'feature', 'pilot', 'spec')", name="ck_scripts_format"),
        CheckConstraint("page_count > 0", name="ck_scripts_page_count"),
        CheckConstraint("status IN ('draft', 'published', 'archived')", name="ck_scripts_status"),
        Index("idx_scripts_status_genre", "status", "genre"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    writer_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    slug: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    logline: Mapped[str] = mapped_column(Text, nullable=False)
    genre: Mapped[str] = mapped_column(Text, nullable=False)
    format: Mapped[str] = mapped_column(Text, nullable=False)
    page_count: Mapped[int] = mapped_column(Integer, nullable=False)
    preview_r2_key: Mapped[str] = mapped_column(Text, nullable=False)
    full_pdf_r2_key: Mapped[str] = mapped_column(Text, nullable=False)
    production_ready: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    price_cents: Mapped[int] = mapped_column(BigInteger, nullable=False, default=0)
    exclusive_price_cents: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)
    allow_rev_share: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    default_rev_share_pct: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False, default=Decimal("0.00"))
    is_exclusively_sold: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="draft")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    writer: Mapped["User"] = relationship("User", back_populates="scripts")
    licenses: Mapped[List["ScriptLicense"]] = relationship("ScriptLicense", back_populates="script")


class Film(Base):
    __tablename__ = "films"
    __table_args__ = (
        CheckConstraint(
            "status IN ('draft', 'in_review', 'published', 'archived')",
            name="ck_films_status",
        ),
        Index("idx_films_status_genre", "status", "genre"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    creator_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    source_script_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("scripts.id", ondelete="SET NULL"), nullable=True
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    slug: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    synopsis: Mapped[str] = mapped_column(Text, nullable=False)
    genre: Mapped[str] = mapped_column(Text, nullable=False)
    runtime_seconds: Mapped[int] = mapped_column(Integer, nullable=False)
    tools_used: Mapped[List[str]] = mapped_column(StringArray, nullable=False, default=list)
    stream_video_id: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    trailer_video_id: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    thumbnail_r2_key: Mapped[str] = mapped_column(Text, nullable=False)
    poster_r2_key: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    pack_r2_key: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    price_cents: Mapped[int] = mapped_column(BigInteger, nullable=False, default=0)
    pack_price_cents: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)
    writer_rev_share_pct: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False, default=Decimal("0.00"))
    is_featured: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="draft")
    published_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow)

    creator: Mapped["User"] = relationship("User", back_populates="films")
    source_script: Mapped[Optional["Script"]] = relationship("Script")


class ScriptLicense(Base):
    __tablename__ = "script_licenses"
    __table_args__ = (
        CheckConstraint(
            "license_type IN ('non_exclusive', 'exclusive', 'rev_share')",
            name="ck_script_licenses_type",
        ),
        UniqueConstraint("script_id", "licensee_id", name="uq_script_licenses_script_licensee"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    script_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("scripts.id", ondelete="RESTRICT"), nullable=False
    )
    licensee_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    license_type: Mapped[str] = mapped_column(Text, nullable=False)
    agreed_rev_share_pct: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False, default=Decimal("0.00"))
    certificate_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    script: Mapped["Script"] = relationship("Script", back_populates="licenses")
    licensee: Mapped["User"] = relationship("User")


class Purchase(Base):
    __tablename__ = "purchases"
    __table_args__ = (
        CheckConstraint(
            "item_type IN ('film', 'pack', 'script_non_exclusive', 'script_exclusive')",
            name="ck_purchases_item_type",
        ),
        CheckConstraint("gross_amount_cents >= 0", name="ck_purchases_gross"),
        CheckConstraint("provider IN ('paystack', 'stripe', 'primax')", name="ck_purchases_provider"),
        CheckConstraint("status IN ('pending', 'paid', 'refunded', 'failed')", name="ck_purchases_status"),
        Index("idx_purchases_buyer", "buyer_id", "status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    buyer_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    item_type: Mapped[str] = mapped_column(Text, nullable=False)
    film_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("films.id", ondelete="RESTRICT"), nullable=True
    )
    script_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("scripts.id", ondelete="RESTRICT"), nullable=True
    )
    currency: Mapped[str] = mapped_column(Text, nullable=False, default="USD")
    gross_amount_cents: Mapped[int] = mapped_column(BigInteger, nullable=False)
    provider: Mapped[str] = mapped_column(Text, nullable=False)
    provider_ref: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    idempotency_key: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="pending")
    paid_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    buyer: Mapped["User"] = relationship("User")
    splits: Mapped[List["PayoutSplit"]] = relationship("PayoutSplit", back_populates="purchase", cascade="all, delete-orphan")


class PayoutSplit(Base):
    __tablename__ = "payout_splits"
    __table_args__ = (
        CheckConstraint("recipient_type IN ('platform', 'creator', 'writer')", name="ck_payout_splits_recipient"),
        CheckConstraint("status IN ('pending', 'settled')", name="ck_payout_splits_status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    purchase_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("purchases.id", ondelete="CASCADE"), nullable=False
    )
    recipient_type: Mapped[str] = mapped_column(Text, nullable=False)
    recipient_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    amount_cents: Mapped[int] = mapped_column(BigInteger, nullable=False)
    percentage: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    purchase: Mapped["Purchase"] = relationship("Purchase", back_populates="splits")


class FilmComment(Base):
    __tablename__ = "film_comments"
    __table_args__ = (Index("idx_film_comments_film_created", "film_id", "created_at"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    film_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("films.id", ondelete="CASCADE"), nullable=False
    )
    author_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    text: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    author: Mapped["User"] = relationship("User")


class FilmBookmark(Base):
    __tablename__ = "film_bookmarks"
    __table_args__ = (UniqueConstraint("user_id", "film_id", name="uq_film_bookmarks_user_film"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    film_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("films.id", ondelete="CASCADE"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class CreatorFollow(Base):
    __tablename__ = "creator_follows"
    __table_args__ = (UniqueConstraint("follower_id", "creator_id", name="uq_creator_follows_pair"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    follower_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    creator_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class UserNotification(Base):
    __tablename__ = "user_notifications"
    __table_args__ = (Index("idx_user_notifications_user_created", "user_id", "created_at"),)

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    kind: Mapped[str] = mapped_column(String(20), nullable=False, default="sale")
    is_read: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)


class GiftOrder(Base):
    __tablename__ = "gift_orders"
    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'paid', 'redeemed', 'cancelled')",
            name="ck_gift_orders_status",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    sender_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    film_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("films.id", ondelete="RESTRICT"), nullable=False
    )
    purchase_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("purchases.id", ondelete="RESTRICT"), unique=True, nullable=False
    )
    recipient_email: Mapped[str] = mapped_column(Text, nullable=False)
    note: Mapped[str] = mapped_column(Text, nullable=False, default="")
    delivery_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    redeem_code: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    sender: Mapped["User"] = relationship("User")
    film: Mapped["Film"] = relationship("Film")
    purchase: Mapped["Purchase"] = relationship("Purchase")
