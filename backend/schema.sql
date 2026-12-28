CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Users & Creators
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           TEXT UNIQUE NOT NULL,
    username        TEXT UNIQUE NOT NULL,
    display_name    TEXT NOT NULL,
    role            TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('viewer', 'creator', 'admin')),
    bio             TEXT,
    avatar_url      TEXT,
    banner_url      TEXT,
    is_verified     BOOLEAN NOT NULL DEFAULT FALSE,
    -- Payout details for Paystack / Stripe Connect / $PRIMAX wallet
    payout_provider TEXT CHECK (payout_provider IN ('paystack', 'stripe', 'primax')),
    payout_acct_id  TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Scripts listed in the Script Marketplace
CREATE TABLE scripts (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    writer_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title                 TEXT NOT NULL,
    slug                  TEXT UNIQUE NOT NULL,
    logline               TEXT NOT NULL,
    genre                 TEXT NOT NULL,
    format                TEXT NOT NULL CHECK (format IN ('short', 'feature', 'pilot', 'spec')),
    page_count            INTEGER NOT NULL CHECK (page_count > 0),
    preview_r2_key        TEXT NOT NULL,         -- Watermarked Act 1 / 3-5 page sample
    full_pdf_r2_key       TEXT NOT NULL,         -- Locked full screenplay PDF
    production_ready      BOOLEAN NOT NULL DEFAULT FALSE, -- Includes character sheets/boards
    price_cents           BIGINT NOT NULL DEFAULT 0,      -- 0 if rev-share only
    exclusive_price_cents BIGINT,
    allow_rev_share       BOOLEAN NOT NULL DEFAULT FALSE,
    default_rev_share_pct NUMERIC(5,2) NOT NULL DEFAULT 0.00, -- e.g. 20.00 for 20%
    is_exclusively_sold   BOOLEAN NOT NULL DEFAULT FALSE,
    status                TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Films / Animated Shorts
CREATE TABLE films (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    source_script_id     UUID REFERENCES scripts(id) ON DELETE SET NULL,
    title                TEXT NOT NULL,
    slug                 TEXT UNIQUE NOT NULL,
    synopsis             TEXT NOT NULL,
    genre                TEXT NOT NULL,
    runtime_seconds      INTEGER NOT NULL,
    tools_used           TEXT[] NOT NULL DEFAULT '{}', -- e.g. {'Kling 1.6', 'Midjourney', 'ElevenLabs'}
    stream_video_id      TEXT,                         -- Cloudflare Stream / Mux Asset ID (full film)
    trailer_video_id     TEXT,                         -- Public trailer asset ID
    thumbnail_r2_key     TEXT NOT NULL,
    poster_r2_key        TEXT,
    pack_r2_key          TEXT,                         -- Optional .zip workflow/prompt pack
    price_cents          BIGINT NOT NULL DEFAULT 0,    -- 0 = free to stream
    pack_price_cents     BIGINT,
    writer_rev_share_pct NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    is_featured          BOOLEAN NOT NULL DEFAULT FALSE,
    status               TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'published', 'archived')),
    published_at         TIMESTAMPTZ,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Script Licenses (Links a filmmaker to a script they legally licensed)
CREATE TABLE script_licenses (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    script_id            UUID NOT NULL REFERENCES scripts(id) ON DELETE RESTRICT,
    licensee_id          UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    license_type         TEXT NOT NULL CHECK (license_type IN ('non_exclusive', 'exclusive', 'rev_share')),
    agreed_rev_share_pct NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    certificate_url      TEXT,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (script_id, licensee_id)
);

-- Unified Purchases & Unlocks
CREATE TABLE purchases (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_id           UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    item_type          TEXT NOT NULL CHECK (item_type IN ('film', 'pack', 'script_non_exclusive', 'script_exclusive')),
    film_id            UUID REFERENCES films(id) ON DELETE RESTRICT,
    script_id          UUID REFERENCES scripts(id) ON DELETE RESTRICT,
    currency           TEXT NOT NULL DEFAULT 'USD', -- 'USD' or 'PRIMAX'
    gross_amount_cents BIGINT NOT NULL CHECK (gross_amount_cents >= 0),
    provider           TEXT NOT NULL CHECK (provider IN ('paystack', 'stripe', 'primax')),
    provider_ref       TEXT UNIQUE NOT NULL,
    idempotency_key    TEXT UNIQUE NOT NULL,
    status             TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'refunded', 'failed')),
    paid_at            TIMESTAMPTZ,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Immutable Ledger for Revenue Splits
CREATE TABLE payout_splits (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    purchase_id    UUID NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
    recipient_type TEXT NOT NULL CHECK (recipient_type IN ('platform', 'creator', 'writer')),
    recipient_id   UUID REFERENCES users(id) ON DELETE SET NULL, -- NULL for platform cut
    amount_cents   BIGINT NOT NULL,
    percentage     NUMERIC(5,2) NOT NULL,
    status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'settled')),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_films_status_genre ON films(status, genre);
CREATE INDEX idx_scripts_status_genre ON scripts(status, genre);
CREATE INDEX idx_purchases_buyer ON purchases(buyer_id, status);

CREATE TABLE auth_credentials (
    user_id       UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    password_hash TEXT NOT NULL
);

CREATE TABLE film_comments (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    film_id    UUID NOT NULL REFERENCES films(id) ON DELETE CASCADE,
    author_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    text       TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE film_bookmarks (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    film_id    UUID NOT NULL REFERENCES films(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, film_id)
);

CREATE TABLE creator_follows (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    creator_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (follower_id, creator_id)
);

CREATE TABLE user_notifications (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title      TEXT NOT NULL,
    body       TEXT NOT NULL,
    kind       TEXT NOT NULL DEFAULT 'sale',
    is_read    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE gift_orders (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    film_id         UUID NOT NULL REFERENCES films(id) ON DELETE RESTRICT,
    purchase_id     UUID NOT NULL UNIQUE REFERENCES purchases(id) ON DELETE RESTRICT,
    recipient_email TEXT NOT NULL,
    note            TEXT NOT NULL DEFAULT '',
    delivery_at     TIMESTAMPTZ,
    redeem_code     TEXT NOT NULL UNIQUE,
    status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'paid', 'redeemed', 'cancelled')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_film_comments_film_created ON film_comments(film_id, created_at);
CREATE INDEX idx_user_notifications_user_created ON user_notifications(user_id, created_at);

CREATE TABLE IF NOT EXISTS creator_profiles (
    user_id          UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    location         TEXT NOT NULL DEFAULT '',
    website          TEXT NOT NULL DEFAULT '',
    x_handle         TEXT NOT NULL DEFAULT '',
    instagram_handle TEXT NOT NULL DEFAULT '',
    specialties      TEXT[] NOT NULL DEFAULT '{}'
);
