"""What a signed-in creator can see and change about their own account and work."""
from typing import List
import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import CreatorProfile, Film, Script, User
from app.routers.creators import creator_details
from app.schemas.schemas import (
    FilmOut,
    MyProfileOut,
    ProfileImageUploadIn,
    ProfileImageUploadOut,
    ProfileUpdate,
    ScriptOut,
)
from app.services.storage_r2 import (
    STORED_IMAGE_PREFIX,
    create_presigned_upload_url,
    object_exists,
)

router = APIRouter(prefix="/me", tags=["Creator Studio"])

_EXTENSIONS = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}
_PROFILE_FIELDS = ("location", "website", "x_handle", "instagram_handle", "specialties")


def _my_profile(user: User) -> MyProfileOut:
    return MyProfileOut(**creator_details(user), email=user.email, role=user.role)


def _image_prefix(user: User, kind: str) -> str:
    return f"images/creators/{user.id}/{kind}-"


@router.get("/profile", response_model=MyProfileOut)
def get_my_profile(current_user: User = Depends(get_current_user)):
    return _my_profile(current_user)


@router.post("/profile/image-upload", response_model=ProfileImageUploadOut, status_code=201)
def create_profile_image_upload(
    payload: ProfileImageUploadIn,
    current_user: User = Depends(get_current_user),
):
    # A new key per upload, so browsers never show the previous image from cache.
    key = f"{_image_prefix(current_user, payload.kind)}{uuid.uuid4().hex}.{_EXTENSIONS[payload.content_type]}"
    return ProfileImageUploadOut(key=key, upload_url=create_presigned_upload_url(key))


@router.patch("/profile", response_model=MyProfileOut)
def update_my_profile(
    payload: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    changes = payload.model_dump(exclude_unset=True, exclude_none=True)

    for kind in ("avatar", "banner"):
        key = changes.pop(f"{kind}_key", None)
        if key is None:
            continue
        if key and not key.startswith(_image_prefix(current_user, kind)):
            raise HTTPException(status_code=403, detail="That image belongs to another account")
        if key and not object_exists(key):
            raise HTTPException(status_code=400, detail="Upload the image before saving")
        setattr(current_user, f"{kind}_url", f"{STORED_IMAGE_PREFIX}{key}" if key else None)

    if "username" in changes:
        current_user.username = changes["username"].lower()
    for field in ("display_name", "bio"):
        if field in changes:
            setattr(current_user, field, changes[field])
    # Same choice people get at sign-up. Admins keep their role.
    if changes.get("role") == "creator" and current_user.role == "viewer":
        current_user.role = "creator"

    details = {field: changes[field] for field in _PROFILE_FIELDS if field in changes}
    if details:
        if not current_user.profile:
            current_user.profile = CreatorProfile(user_id=current_user.id)
        for field, value in details.items():
            setattr(current_user.profile, field, value)

    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(status_code=409, detail="That username is already taken") from error
    db.refresh(current_user)
    return _my_profile(current_user)


@router.get("/films", response_model=List[FilmOut])
def list_my_films(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Every film the creator owns, including drafts and hidden ones."""
    return (
        db.query(Film)
        .options(joinedload(Film.creator))
        .filter(Film.creator_id == current_user.id)
        .order_by(Film.created_at.desc())
        .all()
    )


@router.get("/scripts", response_model=List[ScriptOut])
def list_my_scripts(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Every script the writer owns, including drafts and hidden ones."""
    return (
        db.query(Script)
        .options(joinedload(Script.writer))
        .filter(Script.writer_id == current_user.id)
        .order_by(Script.created_at.desc())
        .all()
    )
