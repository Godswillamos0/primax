from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.models.models import User
from app.schemas.schemas import CreatorOut, CreatorSummary

router = APIRouter(prefix="/creators", tags=["Creators"])


def creator_details(user: User) -> dict:
    """Fields shared by the public creator page and the owner's own profile."""
    profile = user.profile
    details = CreatorSummary.model_validate(user).model_dump()
    if profile:
        details.update(
            location=profile.location,
            website=profile.website,
            x_handle=profile.x_handle,
            instagram_handle=profile.instagram_handle,
            specialties=profile.specialties,
        )
    return details


@router.get("", response_model=List[CreatorOut])
def list_creators(db: Session = Depends(get_db)):
    creators = (
        db.query(User)
        .options(joinedload(User.profile))
        .filter(User.role == "creator")
        .order_by(User.is_verified.desc(), User.created_at.asc())
        .all()
    )
    return [CreatorOut(**creator_details(creator)) for creator in creators]


@router.get("/{username}", response_model=CreatorOut)
def get_creator_profile(username: str, db: Session = Depends(get_db)):
    creator = db.query(User).filter(User.username == username).first()
    if not creator:
        raise HTTPException(status_code=404, detail="Creator not found")
    return CreatorOut(**creator_details(creator))
