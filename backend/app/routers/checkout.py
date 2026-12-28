import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import Film, GiftOrder, PayoutSplit, Purchase, Script, ScriptLicense, User
from app.schemas.schemas import (
    CheckoutSessionIn,
    CheckoutSessionOut,
    DashboardOverviewOut,
    LibraryOut,
    PayoutSplitOut,
    TransactionOut,
)

router = APIRouter(tags=["Checkout, Library & Dashboard"])


@router.post("/checkout/session", response_model=CheckoutSessionOut, status_code=201)
def create_checkout_session(
    payload: CheckoutSessionIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Idempotency check: return existing session if already created
    existing = (
        db.query(Purchase)
        .filter(Purchase.idempotency_key == payload.idempotency_key)
        .first()
    )
    if existing:
        return CheckoutSessionOut(
            purchase_id=existing.id,
            provider=existing.provider,
            provider_ref=existing.provider_ref,
            currency=existing.currency,
            gross_amount_cents=existing.gross_amount_cents,
            payment_url=None,
            status=existing.status,
        )

    gross_cents = 0
    if payload.item_type in ("film", "pack"):
        if not payload.film_id:
            raise HTTPException(status_code=400, detail="film_id is required for film/pack purchases")
        film = db.get(Film, payload.film_id)
        if not film or film.status != "published":
            raise HTTPException(status_code=404, detail="Film not found")
        gross_cents = (
            film.pack_price_cents if payload.item_type == "pack" and film.pack_price_cents is not None else film.price_cents
        )
    else:
        if not payload.script_id:
            raise HTTPException(status_code=400, detail="script_id is required for script licensing")
        script = db.get(Script, payload.script_id)
        if not script or script.status != "published":
            raise HTTPException(status_code=404, detail="Script not found")
        if script.is_exclusively_sold:
            raise HTTPException(status_code=409, detail="Exclusive rights already sold")
        if payload.item_type == "script_exclusive":
            if script.exclusive_price_cents is None:
                raise HTTPException(status_code=400, detail="Exclusive licensing not enabled for this script")
            gross_cents = script.exclusive_price_cents
        else:
            gross_cents = script.price_cents

    currency = "PRIMAX" if payload.provider == "primax" else "USD"
    provider_ref = f"{payload.provider}_{uuid.uuid4().hex[:14]}"

    purchase = Purchase(
        buyer_id=current_user.id,
        item_type=payload.item_type,
        film_id=payload.film_id,
        script_id=payload.script_id,
        currency=currency,
        gross_amount_cents=gross_cents,
        provider=payload.provider,
        provider_ref=provider_ref,
        idempotency_key=payload.idempotency_key,
        status="pending",
    )
    db.add(purchase)
    db.commit()
    db.refresh(purchase)

    return CheckoutSessionOut(
        purchase_id=purchase.id,
        provider=purchase.provider,
        provider_ref=purchase.provider_ref,
        currency=purchase.currency,
        gross_amount_cents=purchase.gross_amount_cents,
        payment_url=None,
        status=purchase.status,
    )


@router.get("/checkout/session/{purchase_id}", response_model=CheckoutSessionOut)
def get_checkout_session(
    purchase_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    purchase = db.get(Purchase, purchase_id)
    if not purchase:
        raise HTTPException(status_code=404, detail="Checkout session not found")
    if purchase.buyer_id != current_user.id:
        raise HTTPException(status_code=403, detail="This checkout session belongs to another account")
    return CheckoutSessionOut(
        purchase_id=purchase.id,
        provider=purchase.provider,
        provider_ref=purchase.provider_ref,
        currency=purchase.currency,
        gross_amount_cents=purchase.gross_amount_cents,
        payment_url=None,
        status=purchase.status,
    )


@router.get("/library", response_model=LibraryOut)
def get_my_library(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    paid_purchases = (
        db.query(Purchase)
        .filter(Purchase.buyer_id == current_user.id, Purchase.status == "paid")
        .all()
    )
    film_ids = {p.film_id for p in paid_purchases if p.film_id and p.item_type == "film"}
    pack_ids = {p.film_id for p in paid_purchases if p.film_id and p.item_type == "pack"}
    redeemed_gift_ids = {
        row.film_id
        for row in db.query(GiftOrder)
        .filter(
            GiftOrder.recipient_email == current_user.email,
            GiftOrder.status == "redeemed",
        )
        .all()
    }
    film_ids.update(redeemed_gift_ids)

    # Free films are open to everyone once published. Purchases stay even if the film is hidden later.
    unlocked_films = (
        db.query(Film)
        .options(joinedload(Film.creator))
        .filter((Film.id.in_(film_ids)) | ((Film.price_cents == 0) & (Film.status == "published")))
        .all()
    )
    production_packs = (
        db.query(Film).options(joinedload(Film.creator)).filter(Film.id.in_(pack_ids)).all()
        if pack_ids
        else []
    )

    licenses = (
        db.query(ScriptLicense)
        .filter(ScriptLicense.licensee_id == current_user.id)
        .all()
    )
    licensed_script_ids = {lic.script_id for lic in licenses}
    licensed_scripts = (
        db.query(Script)
        .options(joinedload(Script.writer))
        .filter(Script.id.in_(licensed_script_ids))
        .all()
        if licensed_script_ids
        else []
    )

    return LibraryOut(
        unlocked_films=unlocked_films,
        licensed_scripts=licensed_scripts,
        production_packs=production_packs,
    )


@router.get("/dashboard/overview", response_model=DashboardOverviewOut)
def get_dashboard_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Creator / writer splits earned by current user
    earned_splits = (
        db.query(PayoutSplit)
        .filter(PayoutSplit.recipient_id == current_user.id)
        .all()
    )
    total_revenue_cents = sum(s.amount_cents for s in earned_splits)

    creator_film_ids = [
        f.id for f in db.query(Film.id).filter(Film.creator_id == current_user.id).all()
    ]
    writer_script_ids = [
        s.id for s in db.query(Script.id).filter(Script.writer_id == current_user.id).all()
    ]

    film_unlocks = (
        db.query(Purchase)
        .filter(
            Purchase.status == "paid",
            Purchase.film_id.in_(creator_film_ids),
        )
        .count()
        if creator_film_ids
        else 0
    )

    script_licenses = (
        db.query(ScriptLicense)
        .filter(ScriptLicense.script_id.in_(writer_script_ids))
        .count()
        if writer_script_ids
        else 0
    )

    recent_purchases = (
        db.query(Purchase)
        .options(joinedload(Purchase.splits))
        .join(PayoutSplit, PayoutSplit.purchase_id == Purchase.id)
        .filter(PayoutSplit.recipient_id == current_user.id)
        .filter(Purchase.status == "paid")
        .order_by(Purchase.paid_at.desc())
        .distinct()
        .limit(10)
        .all()
    )

    txs = [
        TransactionOut(
            purchase_id=p.id,
            item_type=p.item_type,
            currency=p.currency,
            gross_amount_cents=p.gross_amount_cents,
            provider=p.provider,
            status=p.status,
            paid_at=p.paid_at,
            splits=[PayoutSplitOut.model_validate(s) for s in p.splits],
        )
        for p in recent_purchases
    ]

    return DashboardOverviewOut(
        total_revenue_cents=total_revenue_cents,
        film_unlocks=film_unlocks,
        script_licenses=script_licenses,
        available_balance_cents=total_revenue_cents,
        recent_transactions=txs,
    )
