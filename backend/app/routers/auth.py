import hashlib
import hmac
import secrets
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.config import settings
from app.core.security import (
    ACCESS_COOKIE,
    REFRESH_COOKIE,
    clear_auth_cookies,
    create_access_token,
    create_refresh_token,
    decode_access_token,
    get_current_user,
    set_auth_cookies,
)
from app.core.session_store import session_store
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


def _session_for(user: User, response: Response) -> AuthSessionOut:
    access_token = create_access_token(user.id, user.role)
    refresh_token = create_refresh_token(user.id)

    access_payload = decode_access_token(access_token)
    refresh_payload = decode_access_token(refresh_token)
    session_store.store_access(
        access_payload["jti"],
        str(user.id),
        settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )
    session_store.store_refresh(
        refresh_payload["jti"],
        str(user.id),
        settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
    )
    set_auth_cookies(response, access_token, refresh_token)
    return AuthSessionOut(access_token=access_token, user=AuthUserOut.model_validate(user))


@router.post("/register", response_model=AuthSessionOut, status_code=status.HTTP_201_CREATED)
def register(payload: AuthRegisterIn, response: Response, db: Session = Depends(get_db)):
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
    return _session_for(user, response)


@router.post("/login", response_model=AuthSessionOut)
def login(payload: AuthLoginIn, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    credential = db.get(AuthCredential, user.id) if user else None
    if not user or not credential or not _verify_password(payload.password, credential.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return _session_for(user, response)


@router.post("/refresh", response_model=AuthSessionOut)
def refresh(request: Request, response: Response, db: Session = Depends(get_db)):
    refresh_token = request.cookies.get(REFRESH_COOKIE)
    if not refresh_token:
        clear_auth_cookies(response)
        raise HTTPException(status_code=401, detail="Refresh token required")

    try:
        payload = decode_access_token(refresh_token)
        user_id = uuid.UUID(payload["sub"])
    except (HTTPException, ValueError):
        clear_auth_cookies(response)
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token")

    refresh_jti = payload.get("jti")
    if not refresh_jti or session_store.refresh_user(refresh_jti) != str(user_id):
        clear_auth_cookies(response)
        raise HTTPException(status_code=401, detail="Refresh token revoked")

    user = db.get(User, user_id)
    if not user:
        session_store.revoke_refresh(refresh_jti)
        clear_auth_cookies(response)
        raise HTTPException(status_code=401, detail="User not found")

    session_store.revoke_refresh(refresh_jti)
    return _session_for(user, response)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(request: Request, response: Response):
    access_token = request.cookies.get(ACCESS_COOKIE)
    refresh_token = request.cookies.get(REFRESH_COOKIE)

    for token, revoke in (
        (access_token, session_store.revoke_access),
        (refresh_token, session_store.revoke_refresh),
    ):
        if token:
            try:
                payload = decode_access_token(token)
                if payload.get("jti"):
                    revoke(payload["jti"])
            except HTTPException:
                pass

    clear_auth_cookies(response)
    response.status_code = status.HTTP_204_NO_CONTENT


@router.get("/me", response_model=AuthUserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
