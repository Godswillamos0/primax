from datetime import datetime, timezone
from decimal import Decimal
import re
from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user, get_optional_user
from app.models.models import Film, GiftOrder, Purchase, Script, ScriptLicense, User
from app.schemas.schemas import (
    FilmCreate,
    FilmOut,
    FilmUploadUrlsOut,
    MediaDownloadOut,
    PlaybackTokenOut,
)
from app.services.storage_r2 import (
    create_presigned_download_url,
    create_presigned_upload_url,
    object_exists,
)
from app.services.streaming import create_signed_playback_token

router = APIRouter(prefix="/films", tags=["Films"])


def _slugify(value: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-") or "film"
    return f"{base}-{uuid.uuid4().hex[:6]}"


@router.get("", response_model=List[FilmOut])
def list_films(
    genre: Optional[str] = Query(default=None),
    tool: Optional[str] = Query(default=None),
    price: Optional[str] = Query(default=None, pattern="^(free|paid)$"),
    featured: Optional[bool] = Query(default=None),
    q: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(Film).options(joinedload(Film.creator)).filter(Film.status == "published")

    if genre:
        query = query.filter(Film.genre.ilike(genre))
    if price == "free":
        query = query.filter(Film.price_cents == 0)
    elif price == "paid":
        query = query.filter(Film.price_cents > 0)
    if featured is not None:
        query = query.filter(Film.is_featured == featured)
    if q:
        like = f"%{q}%"
        query = query.filter((Film.title.ilike(like)) | (Film.synopsis.ilike(like)))

    films = query.order_by(Film.is_featured.desc(), Film.created_at.desc()).all()
    if tool:
        films = [f for f in films if tool.lower() in [t.lower() for t in (f.tools_used or [])]]
    return films


@router.get("/{slug}", response_model=FilmOut)
def get_film_by_slug(slug: str, db: Session = Depends(get_db)):
    film = (
        db.query(Film)
        .options(joinedload(Film.creator))
        .filter(Film.slug == slug, Film.status == "published")
        .first()
    )
    if not film:
        raise HTTPException(status_code=404, detail="Film not found")
    return film


@router.get("/{film_id}/playback", response_model=PlaybackTokenOut)
def get_film_playback_token(
    film_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    film = db.get(Film, film_id)
    if not film or film.status != "published":
        raise HTTPException(status_code=404, detail="Film not found")

    unlocked = film.price_cents == 0
    if not unlocked and current_user:
        paid_purchase = (
            db.query(Purchase)
            .filter(
                Purchase.buyer_id == current_user.id,
                Purchase.film_id == film.id,
                Purchase.item_type.in_(["film", "pack"]),
                Purchase.status == "paid",
            )
            .first()
        )
        gifted_unlock = (
            db.query(GiftOrder)
            .filter(
                GiftOrder.film_id == film.id,
                GiftOrder.recipient_email == current_user.email,
                GiftOrder.status == "redeemed",
            )
            .first()
        )
        unlocked = paid_purchase is not None or gifted_unlock is not None

    if not unlocked:
        raise HTTPException(status_code=402, detail="Film unlock required to stream full runtime")

    viewer_id = current_user.id if current_user else uuid.UUID(int=0)
    asset_id = film.stream_video_id or f"stream-{film.slug}"
    hls_url, token = create_signed_playback_token(asset_id, viewer_id, expires_in_seconds=3600)
    return PlaybackTokenOut(
        film_id=film.id,
        unlocked=True,
        hls_url=hls_url,
        token=token,
        expires_in_seconds=3600,
    )


@router.get("/{film_id}/pack-download", response_model=MediaDownloadOut)
def get_film_pack_download(
    film_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    film = db.get(Film, film_id)
    if not film or not film.pack_r2_key:
        raise HTTPException(status_code=404, detail="Production pack not found")
    purchase = (
        db.query(Purchase)
        .filter(
            Purchase.buyer_id == current_user.id,
            Purchase.film_id == film.id,
            Purchase.item_type == "pack",
            Purchase.status == "paid",
        )
        .first()
    )
    if not purchase:
        raise HTTPException(status_code=403, detail="An active production pack purchase is required")
    return MediaDownloadOut(
        download_url=create_presigned_download_url(film.pack_r2_key, expires_in=300),
        expires_in_seconds=300,
    )


@router.post("", response_model=FilmUploadUrlsOut, status_code=201)
def create_draft_film(
    payload: FilmCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    slug = payload.slug or _slugify(payload.title)
    writer_rev_pct = Decimal("0.00")

    if payload.source_script_id:
        script = db.get(Script, payload.source_script_id)
        if not script:
            raise HTTPException(status_code=404, detail="Source script not found")
        lic = (
            db.query(ScriptLicense)
            .filter(
                ScriptLicense.script_id == script.id,
                ScriptLicense.licensee_id == current_user.id,
            )
            .first()
        )
        writer_rev_pct = lic.agreed_rev_share_pct if lic else script.default_rev_share_pct

    film_id = uuid.uuid4()
    thumb_key = payload.thumbnail_r2_key or f"images/films/{film_id}/thumbnail.jpg"
    poster_key = payload.poster_r2_key or f"images/films/{film_id}/poster.jpg"

    film = Film(
        id=film_id,
        creator_id=current_user.id,
        source_script_id=payload.source_script_id,
        title=payload.title,
        slug=slug,
        synopsis=payload.synopsis,
        genre=payload.genre,
        runtime_seconds=payload.runtime_seconds,
        tools_used=payload.tools_used,
        stream_video_id=f"stream-{film_id.hex[:10]}",
        trailer_video_id=f"trailer-{film_id.hex[:10]}",
        thumbnail_r2_key=thumb_key,
        poster_r2_key=poster_key,
        pack_r2_key=f"video/films/{film_id}/production-pack.zip" if payload.pack_price_cents else None,
        price_cents=payload.price_cents,
        pack_price_cents=payload.pack_price_cents,
        writer_rev_share_pct=writer_rev_pct,
        status="draft",
    )
    upload_urls = {
        "main_video": create_presigned_upload_url(f"video/films/{film.id}/master.mp4"),
        "trailer": create_presigned_upload_url(f"video/films/{film.id}/trailer.mp4"),
        "thumbnail": create_presigned_upload_url(thumb_key),
        "poster": create_presigned_upload_url(poster_key),
    }
    if film.pack_r2_key:
        upload_urls["production_pack"] = create_presigned_upload_url(film.pack_r2_key)

    db.add(film)
    db.commit()
    db.refresh(film)

    return FilmUploadUrlsOut(
        film=film,
        upload_urls=upload_urls,
    )


@router.post("/{film_id}/publish", response_model=FilmOut)
def publish_film(
    film_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    film = db.get(Film, film_id)
    if not film:
        raise HTTPException(status_code=404, detail="Film not found")
    if film.creator_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the creator can publish this film")
    required_assets = [
        f"video/films/{film.id}/master.mp4",
        f"video/films/{film.id}/trailer.mp4",
        film.thumbnail_r2_key,
    ]
    if film.poster_r2_key:
        required_assets.append(film.poster_r2_key)
    if not all(object_exists(key) for key in required_assets):
        raise HTTPException(status_code=400, detail="Required media assets must be uploaded before publishing")
    if not film.stream_video_id:
        raise HTTPException(status_code=400, detail="A Cloudflare Stream video asset is required before publishing")

    film.status = "published"
    film.published_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(film)
    return film
