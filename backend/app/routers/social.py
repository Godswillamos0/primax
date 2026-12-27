from datetime import datetime, timezone
import secrets
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import (
    CreatorFollow,
    Film,
    FilmBookmark,
    FilmComment,
    GiftOrder,
    Purchase,
    User,
    UserNotification,
)
from app.schemas.schemas import (
    FilmCommentCreate,
    FilmCommentOut,
    GiftCreateIn,
    GiftOrderOut,
    NotificationOut,
)

router = APIRouter(tags=["Social & Gifts"])


@router.get("/me/bookmarks", response_model=list[uuid.UUID])
def list_bookmarks(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return [
        row.film_id
        for row in db.query(FilmBookmark).filter(FilmBookmark.user_id == current_user.id).all()
    ]


@router.put("/films/{film_id}/bookmark", status_code=status.HTTP_204_NO_CONTENT)
def add_bookmark(
    film_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not db.get(Film, film_id):
        raise HTTPException(status_code=404, detail="Film not found")
    existing = (
        db.query(FilmBookmark)
        .filter(FilmBookmark.user_id == current_user.id, FilmBookmark.film_id == film_id)
        .first()
    )
    if not existing:
        db.add(FilmBookmark(user_id=current_user.id, film_id=film_id))
        db.commit()


@router.delete("/films/{film_id}/bookmark", status_code=status.HTTP_204_NO_CONTENT)
def remove_bookmark(
    film_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    row = (
        db.query(FilmBookmark)
        .filter(FilmBookmark.user_id == current_user.id, FilmBookmark.film_id == film_id)
        .first()
    )
    if row:
        db.delete(row)
        db.commit()


@router.get("/me/follows", response_model=list[uuid.UUID])
def list_follows(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return [
        row.creator_id
        for row in db.query(CreatorFollow).filter(CreatorFollow.follower_id == current_user.id).all()
    ]


@router.put("/creators/{creator_id}/follow", status_code=status.HTTP_204_NO_CONTENT)
def follow_creator(
    creator_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    creator = db.get(User, creator_id)
    if not creator or creator.role != "creator":
        raise HTTPException(status_code=404, detail="Creator not found")
    if creator.id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot follow your own account")
    existing = (
        db.query(CreatorFollow)
        .filter(CreatorFollow.follower_id == current_user.id, CreatorFollow.creator_id == creator.id)
        .first()
    )
    if not existing:
        db.add(CreatorFollow(follower_id=current_user.id, creator_id=creator.id))
        db.add(
            UserNotification(
                user_id=creator.id,
                title="New follower",
                body=f"{current_user.display_name} followed your creator profile.",
                kind="follow",
            )
        )
        db.commit()


@router.delete("/creators/{creator_id}/follow", status_code=status.HTTP_204_NO_CONTENT)
def unfollow_creator(
    creator_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    row = (
        db.query(CreatorFollow)
        .filter(CreatorFollow.follower_id == current_user.id, CreatorFollow.creator_id == creator_id)
        .first()
    )
    if row:
        db.delete(row)
        db.commit()


@router.get("/films/{film_id}/comments", response_model=list[FilmCommentOut])
def list_film_comments(film_id: uuid.UUID, db: Session = Depends(get_db)):
    if not db.get(Film, film_id):
        raise HTTPException(status_code=404, detail="Film not found")
    comments = (
        db.query(FilmComment)
        .options(joinedload(FilmComment.author))
        .filter(FilmComment.film_id == film_id)
        .order_by(FilmComment.created_at.desc())
        .all()
    )
    return [
        FilmCommentOut(
            id=comment.id,
            author=comment.author.display_name,
            username=comment.author.username,
            text=comment.text,
            created_at=comment.created_at,
        )
        for comment in comments
    ]


@router.post("/films/{film_id}/comments", response_model=FilmCommentOut, status_code=201)
def add_film_comment(
    film_id: uuid.UUID,
    payload: FilmCommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    film = db.get(Film, film_id)
    if not film or film.status != "published":
        raise HTTPException(status_code=404, detail="Film not found")
    comment = FilmComment(
        film_id=film.id,
        author_id=current_user.id,
        text=payload.text.strip(),
    )
    db.add(comment)
    if film.creator_id != current_user.id:
        db.add(
            UserNotification(
                user_id=film.creator_id,
                title="New screening note",
                body=f"{current_user.display_name} commented on {film.title}.",
                kind="release",
            )
        )
    db.commit()
    db.refresh(comment)
    return FilmCommentOut(
        id=comment.id,
        author=current_user.display_name,
        username=current_user.username,
        text=comment.text,
        created_at=comment.created_at,
    )


@router.get("/notifications", response_model=list[NotificationOut])
def list_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(UserNotification)
        .filter(UserNotification.user_id == current_user.id)
        .order_by(UserNotification.created_at.desc())
        .limit(50)
        .all()
    )


@router.post("/notifications/read-all", status_code=status.HTTP_204_NO_CONTENT)
def mark_notifications_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    (
        db.query(UserNotification)
        .filter(
            UserNotification.user_id == current_user.id,
            UserNotification.is_read.is_(False),
        )
        .update({UserNotification.is_read: True}, synchronize_session=False)
    )
    db.commit()


def _gift_response(order: GiftOrder) -> GiftOrderOut:
    redeem_code = None
    if order.status in {"paid", "redeemed"}:
        redeem_code = order.redeem_code
    return GiftOrderOut(
        id=order.id,
        film_id=order.film_id,
        film_title=order.film.title,
        purchase_id=order.purchase_id,
        provider_ref=order.purchase.provider_ref,
        recipient_email=order.recipient_email,
        note=order.note,
        delivery_at=order.delivery_at,
        status=order.status,
        checkout_url=None,
        redeem_code=redeem_code,
        created_at=order.created_at,
    )


@router.post("/gifts", response_model=GiftOrderOut, status_code=201)
def create_gift_order(
    payload: GiftCreateIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    film = db.get(Film, payload.film_id)
    if not film or film.status != "published":
        raise HTTPException(status_code=404, detail="Film not found")
    if payload.recipient_email.lower().strip() == current_user.email.lower():
        raise HTTPException(status_code=400, detail="You cannot gift a film to your own email")
    if payload.delivery_at and payload.delivery_at <= datetime.now(timezone.utc):
        raise HTTPException(status_code=422, detail="Delivery time must be in the future")

    provider_ref = f"{payload.provider}_{uuid.uuid4().hex[:14]}"
    purchase = Purchase(
        buyer_id=current_user.id,
        item_type="film",
        film_id=film.id,
        currency="PRIMAX" if payload.provider == "primax" else "USD",
        gross_amount_cents=film.price_cents,
        provider=payload.provider,
        provider_ref=provider_ref,
        idempotency_key=f"gift-{uuid.uuid4().hex}",
        status="pending" if film.price_cents else "paid",
        paid_at=None if film.price_cents else datetime.now(timezone.utc),
    )
    db.add(purchase)
    db.flush()
    order = GiftOrder(
        sender_id=current_user.id,
        film_id=film.id,
        purchase_id=purchase.id,
        recipient_email=payload.recipient_email.lower().strip(),
        note=payload.note.strip(),
        delivery_at=payload.delivery_at,
        redeem_code=secrets.token_urlsafe(18),
        status="pending" if film.price_cents else "paid",
    )
    db.add(order)
    if film.price_cents == 0:
        db.add(
            UserNotification(
                user_id=current_user.id,
                title="Gift ready to redeem",
                body=f"{film.title} is ready for {order.recipient_email}.",
                kind="sale",
            )
        )
    db.commit()
    db.refresh(order)
    return _gift_response(order)


@router.get("/gifts", response_model=list[GiftOrderOut])
def list_gift_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    orders = (
        db.query(GiftOrder)
        .options(joinedload(GiftOrder.film), joinedload(GiftOrder.purchase))
        .filter(GiftOrder.sender_id == current_user.id)
        .order_by(GiftOrder.created_at.desc())
        .all()
    )
    return [_gift_response(order) for order in orders]


@router.post("/gifts/redeem/{redeem_code}", response_model=GiftOrderOut)
def redeem_gift(
    redeem_code: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = (
        db.query(GiftOrder)
        .options(joinedload(GiftOrder.film), joinedload(GiftOrder.purchase))
        .filter(GiftOrder.redeem_code == redeem_code)
        .first()
    )
    if not order:
        raise HTTPException(status_code=404, detail="Gift code not found")
    if order.recipient_email.lower() != current_user.email.lower():
        raise HTTPException(status_code=403, detail="This gift was issued to a different email address")
    if order.status == "pending":
        raise HTTPException(status_code=409, detail="Gift payment has not completed")
    if order.status == "redeemed":
        raise HTTPException(status_code=409, detail="Gift has already been redeemed")
    if order.delivery_at and order.delivery_at > datetime.now(timezone.utc):
        raise HTTPException(status_code=409, detail="Gift is scheduled for a future delivery time")

    order.status = "redeemed"
    db.add(
        UserNotification(
            user_id=order.sender_id,
            title="Gift redeemed",
            body=f"{current_user.display_name} redeemed {order.film.title}.",
            kind="sale",
        )
    )
    db.commit()
    db.refresh(order)
    return _gift_response(order)
