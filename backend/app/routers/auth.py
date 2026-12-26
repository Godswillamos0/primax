import hashlib
import hmac
import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import create_access_token, get_current_user
from app.models.models import AuthCredential, User
from app.schemas.schemas import (
    AuthLoginIn,
    AuthRegisterIn,
    AuthSessionOut,
    AuthUserOut,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

_SCRYPT_N = 2**14
_SCRYPT_R = 8
_SCRYPT_P = 1


def _hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=_SCRYPT_N,
        r=_SCRYPT_R,
        p=_SCRYPT_P,
        dklen=64,
    )
    return f"scrypt${_SCRYPT_N}${_SCRYPT_R}${_SCRYPT_P}${salt.hex()}${digest.hex()}"


def _verify_password(password: str, stored_hash: str) -> bool:
    try:
        algorithm, n, r, p, salt_hex, digest_hex = stored_hash.split("$")
        if algorithm != "scrypt":
            return False
        expected = bytes.fromhex(digest_hex)
        actual = hashlib.scrypt(
            password.encode("utf-8"),
            salt=bytes.fromhex(salt_hex),
            n=int(n),
            r=int(r),
            p=int(p),
            dklen=len(expected),
        )
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(actual, expected)


def _session_for(user: User) -> AuthSessionOut:
    return AuthSessionOut(
        access_token=create_access_token(user.id, user.role),
        user=AuthUserOut.model_validate(user),
    )


@router.post("/register", response_model=AuthSessionOut, status_code=status.HTTP_201_CREATED)
def register(payload: AuthRegisterIn, db: Session = Depends(get_db)):
    user = User(
        email=payload.email.lower().strip(),
        username=payload.username.lower().strip(),
        display_name=payload.display_name.strip(),
        role=payload.role,
    )
    db.add(user)
    db.flush()
    db.add(AuthCredential(user_id=user.id, password_hash=_hash_password(payload.password)))
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email or username already exists",
        ) from exc
    db.refresh(user)
    return _session_for(user)


@router.post("/login", response_model=AuthSessionOut)
def login(payload: AuthLoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    credential = db.get(AuthCredential, user.id) if user else None
    if not user or not credential or not _verify_password(payload.password, credential.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return _session_for(user)


@router.get("/me", response_model=AuthUserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
