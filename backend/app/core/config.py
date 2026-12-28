from typing import Optional

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "Primax API"
    API_V1_PREFIX: str = "/api/v1"
    DATABASE_URL: str = "sqlite:///./primax.db"
    REDIS_URL: str = "redis://localhost:6379/0"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,https://primaxlive.xyz"

    # Auth / JWT
    JWT_SECRET: str = "primax-dev-secret-key-at-least-32-bytes-long"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    AUTH_COOKIE_SECURE: bool = True
    AUTH_COOKIE_SAMESITE: str = "none"
    ENABLE_DEMO_AUTH: bool = False

    # Cloudflare R2 & Stream
    R2_ACCOUNT_ID: str = "demo-r2-account"
    R2_ENDPOINT_URL: Optional[str] = None
    R2_ACCESS_KEY_ID: str = ""
    R2_SECRET_ACCESS_KEY: str = ""
    R2_BUCKET: str = "primax"
    R2_PUBLIC_BASE_URL: str = "https://cdn.primax.studio"
    STREAM_ACCOUNT_ID: Optional[str] = None
    STREAM_API_TOKEN: str = ""
    STREAM_CUSTOMER_DOMAIN: str = ""

    # Payment Providers (Paystack, Stripe, $PRIMAX)
    PAYSTACK_SECRET_KEY: str = "sk_test_primax_paystack"
    STRIPE_WEBHOOK_SECRET: str = "whsec_primax_stripe"
    PRIMAX_TREASURY_WALLET: str = "7xKpPrimaxTreasury9vRm"
    PRIMAX_WEBHOOK_SECRET: str = "primax_token_webhook_secret"

    # Platform fee in basis points (1500 = 15.00%)
    PLATFORM_FEE_PCT: float = 15.0

    # Seasonal Flag
    SEASON_THEME: str = "christmas"

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()
