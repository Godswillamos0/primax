import json
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import GiftOrder, Purchase, UserNotification
from app.schemas.schemas import WebhookAckOut
from app.services.payments import (
    settle_purchase_atomic,
    verify_paystack_signature,
    verify_primax_signature,
)

router = APIRouter(prefix="/webhooks", tags=["Webhooks"])


def _settle_gift_if_present(db: Session, purchase: Purchase) -> None:
    gift = db.query(GiftOrder).filter(GiftOrder.purchase_id == purchase.id).first()
    if gift and gift.status == "pending":
        gift.status = "paid"
        db.add(
            UserNotification(
                user_id=gift.sender_id,
                title="Gift payment confirmed",
                body=f"Your gift of {gift.film.title} is ready for {gift.recipient_email}.",
                kind="sale",
            )
        )


def _extract_ref(payload: dict) -> Optional[str]:
    if "data" in payload and isinstance(payload["data"], dict):
        return payload["data"].get("reference") or payload["data"].get("provider_ref")
    return payload.get("provider_ref") or payload.get("reference")


@router.post("/paystack", response_model=WebhookAckOut)
async def paystack_webhook(
    request: Request,
    x_paystack_signature: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    raw_body = await request.body()
    if not verify_paystack_signature(raw_body, x_paystack_signature):
        raise HTTPException(status_code=401, detail="Invalid Paystack HMAC signature")

    payload = json.loads(raw_body.decode("utf-8"))
    provider_ref = _extract_ref(payload)
    if not provider_ref:
        raise HTTPException(status_code=400, detail="Missing provider_ref in webhook payload")

    purchase = db.query(Purchase).filter(Purchase.provider_ref == provider_ref).first()
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")

    newly_settled = settle_purchase_atomic(db, purchase)
    _settle_gift_if_present(db, purchase)
    db.commit()

    return WebhookAckOut(
        ok=True,
        purchase_id=purchase.id,
        status=purchase.status,
        idempotent_replay=not newly_settled,
    )


@router.post("/primax", response_model=WebhookAckOut)
async def primax_token_webhook(
    request: Request,
    x_primax_signature: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
):
    raw_body = await request.body()
    if not verify_primax_signature(raw_body, x_primax_signature):
        raise HTTPException(status_code=401, detail="Invalid $PRIMAX webhook signature")

    payload = json.loads(raw_body.decode("utf-8"))
    provider_ref = _extract_ref(payload)
    if not provider_ref:
        raise HTTPException(status_code=400, detail="Missing provider_ref in webhook payload")

    purchase = db.query(Purchase).filter(Purchase.provider_ref == provider_ref).first()
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")

    newly_settled = settle_purchase_atomic(db, purchase)
    _settle_gift_if_present(db, purchase)
    db.commit()

    return WebhookAckOut(
        ok=True,
        purchase_id=purchase.id,
        status=purchase.status,
        idempotent_replay=not newly_settled,
    )
