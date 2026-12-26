from datetime import datetime, timezone
from decimal import Decimal
import uuid

from sqlalchemy.orm import Session

from app.models.models import Film, Script, User


def seed_initial_data(db: Session) -> None:
    if db.query(User).count() > 0:
        return

    maya = User(
        id=uuid.UUID("11111111-1111-1111-1111-111111111111"),
        email="maya@primax.studio",
        username="maya.chen",
        display_name="Maya Chen",
        role="creator",
        bio="Filmmaker & collector on Primax.",
        is_verified=True,
        payout_provider="primax",
        payout_acct_id="7xKp...9vRm",
    )
    elena = User(
        id=uuid.UUID("22222222-2222-2222-2222-222222222222"),
        email="elena@primax.studio",
        username="rostova.cinema",
        display_name="Elena Rostova",
        role="creator",
        bio="Director crafting brutalist sci-fi cinema with Kling 1.6 and custom LoRAs.",
        is_verified=True,
        payout_provider="stripe",
        payout_acct_id="acct_elena_rostova",
    )
    amara = User(
        id=uuid.UUID("33333333-3333-3333-3333-333333333333"),
        email="amara@primax.studio",
        username="amara.scripts",
        display_name="Amara Osei",
        role="creator",
        bio="Speculative fiction screenwriter focused on Afrofuturist epics and production-ready bibles.",
        is_verified=True,
        payout_provider="paystack",
        payout_acct_id="ACCT_amara_osei",
    )
    db.add_all([maya, elena, amara])
    db.flush()

    halo_script = Script(
        id=uuid.UUID("44444444-4444-4444-4444-444444444444"),
        writer_id=amara.id,
        title="Halo Nine: Acoustic Ghosts",
        slug="halo-nine-acoustic-ghosts",
        logline="A deep-space cartographer discovers a derelict orbital ring that plays back acoustic memories.",
        genre="Sci-Fi",
        format="short",
        page_count=24,
        preview_r2_key="scripts/halo-nine/preview.pdf",
        full_pdf_r2_key="scripts/halo-nine/full.pdf",
        production_ready=True,
        price_cents=12000,
        exclusive_price_cents=145000,
        allow_rev_share=True,
        default_rev_share_pct=Decimal("20.00"),
        status="published",
    )
    solstice_script = Script(
        id=uuid.UUID("55555555-5555-5555-5555-555555555555"),
        writer_id=amara.id,
        title="The Solstice Post Office",
        slug="the-solstice-post-office",
        logline="On the longest winter night aboard a ringed snow station, a courier robot finds one undelivered letter.",
        genre="Sci-Fi",
        format="short",
        page_count=5,
        preview_r2_key="scripts/solstice/preview.pdf",
        full_pdf_r2_key="scripts/solstice/full.pdf",
        production_ready=True,
        price_cents=3500,
        exclusive_price_cents=39000,
        allow_rev_share=True,
        default_rev_share_pct=Decimal("15.00"),
        status="published",
    )
    db.add_all([halo_script, solstice_script])
    db.flush()

    glass_horizon = Film(
        id=uuid.UUID("66666666-6666-6666-6666-666666666666"),
        creator_id=elena.id,
        source_script_id=halo_script.id,
        title="Glass Horizon",
        slug="glass-horizon",
        synopsis="When a salvage cartographer reaches a silent orbital ring above a dying dusk world, she discovers the architecture is memorizing her voice.",
        genre="Sci-Fi",
        runtime_seconds=1122,
        tools_used=["Kling 1.6", "Midjourney", "ElevenLabs", "DaVinci Resolve"],
        stream_video_id="stream-glass-horizon",
        trailer_video_id="trailer-glass-horizon",
        thumbnail_r2_key="images/films/glass-horizon/thumb.jpg",
        poster_r2_key="images/films/glass-horizon/poster.jpg",
        pack_r2_key="video/films/glass-horizon/pack.zip",
        price_cents=400,
        pack_price_cents=1400,
        writer_rev_share_pct=Decimal("20.00"),
        is_featured=True,
        status="published",
        published_at=datetime.now(timezone.utc),
    )
    sunken_choir = Film(
        id=uuid.UUID("77777777-7777-7777-7777-777777777777"),
        creator_id=elena.id,
        title="Below the Thermocline",
        slug="below-the-thermocline",
        synopsis="In a submerged cathedral 4km deep, a porcelain caretaker teaches bioluminescent drifters to sing forgotten hymns.",
        genre="Sci-Fi",
        runtime_seconds=1335,
        tools_used=["Kling 1.6", "Luma Dream Machine", "ElevenLabs"],
        stream_video_id="stream-sunken-choir",
        trailer_video_id="trailer-sunken-choir",
        thumbnail_r2_key="images/films/sunken-choir/thumb.jpg",
        pack_r2_key="video/films/sunken-choir/pack.zip",
        price_cents=0,
        pack_price_cents=1100,
        writer_rev_share_pct=Decimal("0.00"),
        is_featured=False,
        status="published",
        published_at=datetime.now(timezone.utc),
    )
    db.add_all([glass_horizon, sunken_choir])
    db.commit()
