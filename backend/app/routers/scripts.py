import re
from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user, get_optional_user
from app.models.models import Script, ScriptLicense, User
from app.schemas.schemas import ScriptCreate, ScriptDownloadOut, ScriptOut
from app.services.storage_r2 import create_presigned_download_url
from app.services.watermark import render_watermarked_preview_bytes

router = APIRouter(prefix="/scripts", tags=["Scripts"])


def _slugify(value: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-") or "script"
    return f"{base}-{uuid.uuid4().hex[:6]}"


@router.get("", response_model=List[ScriptOut])
def list_scripts(
    genre: Optional[str] = Query(default=None),
    format: Optional[str] = Query(default=None, pattern="^(short|feature|pilot|spec)$"),
    production_ready: Optional[bool] = Query(default=None),
    allow_rev_share: Optional[bool] = Query(default=None),
    max_price: Optional[int] = Query(default=None, ge=0),
    db: Session = Depends(get_db),
):
    query = db.query(Script).options(joinedload(Script.writer)).filter(Script.status == "published")

    if genre:
        query = query.filter(Script.genre.ilike(genre))
    if format:
        query = query.filter(Script.format == format)
    if production_ready is not None:
        query = query.filter(Script.production_ready == production_ready)
    if allow_rev_share is not None:
        query = query.filter(Script.allow_rev_share == allow_rev_share)
    if max_price is not None:
        query = query.filter(Script.price_cents <= max_price)

    return query.order_by(Script.created_at.desc()).all()


@router.get("/{slug}", response_model=ScriptOut)
def get_script_by_slug(slug: str, db: Session = Depends(get_db)):
    script = (
        db.query(Script)
        .options(joinedload(Script.writer))
        .filter(Script.slug == slug, Script.status == "published")
        .first()
    )
    if not script:
        raise HTTPException(status_code=404, detail="Script not found")
    return script


@router.get("/{script_id}/preview")
def stream_watermarked_preview(
    script_id: uuid.UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    script = db.get(Script, script_id)
    if not script or script.status != "published":
        raise HTTPException(status_code=404, detail="Script not found")

    viewer_username = current_user.username if current_user else "guest"
    viewer_ip = request.client.host if request.client else "127.0.0.1"
    content = render_watermarked_preview_bytes(script, viewer_username=viewer_username, viewer_ip=viewer_ip)

    return Response(
        content=content,
        media_type="text/plain; charset=utf-8",
        headers={
            "Content-Disposition": f'inline; filename="{script.slug}-preview.txt"',
            "X-Primax-Watermark": f"@{viewer_username}:{viewer_ip}",
        },
    )


@router.get("/{script_id}/download", response_model=ScriptDownloadOut)
def get_full_script_download(
    script_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    script = db.get(Script, script_id)
    if not script:
        raise HTTPException(status_code=404, detail="Script not found")

    lic = (
        db.query(ScriptLicense)
        .filter(
            ScriptLicense.script_id == script.id,
            ScriptLicense.licensee_id == current_user.id,
        )
        .first()
    )
    if not lic and script.writer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Active script license required to download full PDF")

    download_url = create_presigned_download_url(script.full_pdf_r2_key, expires_in=300)
    return ScriptDownloadOut(
        script_id=script.id,
        download_url=download_url,
        expires_in_seconds=300,
        certificate_url=lic.certificate_url if lic else None,
    )


@router.post("", response_model=ScriptOut, status_code=201)
def create_script(
    payload: ScriptCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    script_id = uuid.uuid4()
    slug = payload.slug or _slugify(payload.title)
    script = Script(
        id=script_id,
        writer_id=current_user.id,
        title=payload.title,
        slug=slug,
        logline=payload.logline,
        genre=payload.genre,
        format=payload.format,
        page_count=payload.page_count,
        preview_r2_key=f"scripts/{script_id}/preview.pdf",
        full_pdf_r2_key=f"scripts/{script_id}/full.pdf",
        production_ready=payload.production_ready,
        price_cents=payload.price_cents,
        exclusive_price_cents=payload.exclusive_price_cents,
        allow_rev_share=payload.allow_rev_share,
        default_rev_share_pct=payload.default_rev_share_pct,
        status="published",
    )
    db.add(script)
    db.commit()
    db.refresh(script)
    return script
