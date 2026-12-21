from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import User
from app.schemas.schemas import CreatorSummary

router = APIRouter(prefix="/creators", tags=["Creators"])


@router.get("", response_model=List[CreatorSummary])
def list_creators(db: Session = Depends(get_db)):
    return (
        db.query(User)
        .filter(User.role == "creator")
        .order_by(User.is_verified.desc(), User.created_at.asc())
        .all()
    )


@router.get("/{username}", response_model=CreatorSummary)
def get_creator_profile(username: str, db: Session = Depends(get_db)):
    creator = db.query(User).filter(User.username == username).first()
    if not creator:
        raise HTTPException(status_code=404, detail="Creator not found")
    return creator
