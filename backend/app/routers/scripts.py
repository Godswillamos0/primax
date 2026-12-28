import re
from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import Script, ScriptLicense, User
from app.schemas.schemas import (
    ScriptCreate,
    ScriptDownloadOut,
    ScriptOut,
    ScriptPreviewOut,
    ScriptUpdate,
    ScriptUploadUrlsOut,
)
from app.services.storage_r2 import (
    create_presigned_download_url,
    create_presigned_upload_url,
    object_exists,
)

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


@router.get("/{script_id}/preview", response_model=ScriptPreviewOut)
def get_watermarked_preview(
    script_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    script = db.get(Script, script_id)
    if not script or script.status != "published":
        raise HTTPException(status_code=404, detail="Script not found")
    return ScriptPreviewOut(
        script_id=script.id,
        preview_url=create_presigned_download_url(script.preview_r2_key, expires_in=300),
        expires_in_seconds=300,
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


@router.post("", response_model=ScriptUploadUrlsOut, status_code=201)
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
        status="draft",
    )
    upload_urls = {
        "preview": create_presigned_upload_url(script.preview_r2_key),
        "full_pdf": create_presigned_upload_url(script.full_pdf_r2_key),
    }
    db.add(script)
    db.commit()
    db.refresh(script)
    return ScriptUploadUrlsOut(
        script=script,
        upload_urls=upload_urls,
    )


def _own_script(db: Session, script_id: uuid.UUID, user: User) -> Script:
    script = db.get(Script, script_id)
    if not script:
        raise HTTPException(status_code=404, detail="Script not found")
    if script.writer_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the writer can edit this script")
    return script


@router.patch("/{script_id}", response_model=ScriptOut)
def update_script(
    script_id: uuid.UUID,
    payload: ScriptUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    script = _own_script(db, script_id, current_user)
    sent = payload.model_dump(exclude_unset=True)
    # Null is meaningful for the exclusive price only: it stops offering exclusive rights.
    changes = {k: v for k, v in sent.items() if v is not None or k == "exclusive_price_cents"}

    if "status" in changes and script.status not in ("published", "archived"):
        raise HTTPException(status_code=409, detail="Launch this script before changing its visibility")
    if "page_count" in changes and script.status != "draft":
        raise HTTPException(status_code=409, detail="The page count is fixed once a script is live")
    for field, value in changes.items():
        setattr(script, field, value)
    db.commit()
    db.refresh(script)
    return script


@router.post("/{script_id}/upload-urls", response_model=ScriptUploadUrlsOut)
def renew_script_upload_urls(
    script_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Fresh upload links, so an interrupted launch can continue with the same draft."""
    script = _own_script(db, script_id, current_user)
    if script.status != "draft":
        raise HTTPException(status_code=409, detail="Only draft scripts can receive uploads")
    return ScriptUploadUrlsOut(
        script=script,
        upload_urls={
            "preview": create_presigned_upload_url(script.preview_r2_key),
            "full_pdf": create_presigned_upload_url(script.full_pdf_r2_key),
        },
    )


@router.post("/{script_id}/publish", response_model=ScriptOut)
def publish_script(
    script_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    script = db.get(Script, script_id)
    if not script:
        raise HTTPException(status_code=404, detail="Script not found")
    if script.writer_id != current_user.id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only the writer can publish this script")
    if not all(object_exists(key) for key in (script.preview_r2_key, script.full_pdf_r2_key)):
        raise HTTPException(status_code=400, detail="Upload the preview and full script PDFs before publishing")

    script.status = "published"
    db.commit()
    db.refresh(script)
    return script
