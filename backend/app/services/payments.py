from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
import hashlib
import hmac
from typing import Optional
import uuid

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.models import Film, PayoutSplit, Purchase, Script, ScriptLicense


def _pct_of(amount_cents: int, pct: Decimal) -> int:
    """Exact integer minor-unit percentage calculation using half-up rounding."""
    raw = (Decimal(amount_cents) * pct) / Decimal("100")
    return int(raw.quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def verify_paystack_signature(raw_body: bytes, signature: Optional[str]) -> bool:
    if not signature:
        return False
    expected = hmac.new(
        settings.PAYSTACK_SECRET_KEY.encode(), raw_body, hashlib.sha512
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


def verify_primax_signature(raw_body: bytes, signature: Optional[str]) -> bool:
    if not signature:
        return False
    expected = hmac.new(
        settings.PRIMAX_WEBHOOK_SECRET.encode(), raw_body, hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


def settle_purchase_atomic(db: Session, purchase: Purchase) -> bool:
    """
    Marks a purchase `paid`, computes immutable `payout_splits` (platform, writer, creator),
    and grants `script_licenses` if a script was licensed — all inside one atomic DB transaction.
    Returns True if newly settled, False if already settled (idempotent replay).
    """
    if purchase.status == "paid":
        return False

    now = datetime.now(timezone.utc)
    purchase.status = "paid"
    purchase.paid_at = now

    gross = int(purchase.gross_amount_cents)
    platform_pct = Decimal(str(settings.PLATFORM_FEE_PCT))
    platform_cents = _pct_of(gross, platform_pct)

    splits_to_insert: list[PayoutSplit] = [
        PayoutSplit(
            purchase_id=purchase.id,
            recipient_type="platform",
            recipient_id=None,
            amount_cents=platform_cents,
            percentage=platform_pct,
            status="settled",
        )
    ]

    if purchase.item_type in ("film", "pack") and purchase.film_id:
        film = db.get(Film, purchase.film_id)
        if not film:
            raise ValueError("Referenced film does not exist")

        writer_pct = Decimal("0.00")
        writer_cents = 0
        writer_id: Optional[uuid.UUID] = None

        if film.source_script_id and film.writer_rev_share_pct > Decimal("0.00"):
            source_script = db.get(Script, film.source_script_id)
            if source_script:
                writer_id = source_script.writer_id
                writer_pct = Decimal(str(film.writer_rev_share_pct))
                writer_cents = _pct_of(gross, writer_pct)
                splits_to_insert.append(
                    PayoutSplit(
                        purchase_id=purchase.id,
                        recipient_type="writer",
                        recipient_id=writer_id,
                        amount_cents=writer_cents,
                        percentage=writer_pct,
                        status="settled",
                    )
                )

        creator_cents = max(0, gross - platform_cents - writer_cents)
        creator_pct = Decimal("100.00") - platform_pct - writer_pct
        splits_to_insert.append(
            PayoutSplit(
                purchase_id=purchase.id,
                recipient_type="creator",
                recipient_id=film.creator_id,
                amount_cents=creator_cents,
                percentage=creator_pct,
                status="settled",
            )
        )

    elif purchase.item_type in ("script_non_exclusive", "script_exclusive") and purchase.script_id:
        script = db.get(Script, purchase.script_id)
        if not script:
            raise ValueError("Referenced script does not exist")

        writer_cents = max(0, gross - platform_cents)
        writer_pct = Decimal("100.00") - platform_pct
        splits_to_insert.append(
            PayoutSplit(
                purchase_id=purchase.id,
                recipient_type="writer",
                recipient_id=script.writer_id,
                amount_cents=writer_cents,
                percentage=writer_pct,
                status="settled",
            )
        )

        license_type = (
            "exclusive"
            if purchase.item_type == "script_exclusive"
            else ("rev_share" if gross == 0 and script.allow_rev_share else "non_exclusive")
        )
        if license_type == "exclusive":
            script.is_exclusively_sold = True

        existing_license = (
            db.query(ScriptLicense)
            .filter(
                ScriptLicense.script_id == script.id,
                ScriptLicense.licensee_id == purchase.buyer_id,
            )
            .first()
        )
        if existing_license:
            existing_license.license_type = license_type
            existing_license.agreed_rev_share_pct = script.default_rev_share_pct
        else:
            db.add(
                ScriptLicense(
                    script_id=script.id,
                    licensee_id=purchase.buyer_id,
                    license_type=license_type,
                    agreed_rev_share_pct=script.default_rev_share_pct,
                    certificate_url=f"https://primax.studio/certificates/{purchase.id}.pdf",
                )
            )

    for split in splits_to_insert:
        db.add(split)

    return True
