from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings
from app.core.database import Base, SessionLocal, engine
from app.routers import auth, checkout, creators, films, scripts, social, studio, webhooks
from app.seed import seed_initial_data
from app.services.storage_r2 import R2NotConfiguredError


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_initial_data(db)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Primax — AI Animated Video & Script Marketplace API",
    lifespan=lifespan,
)


@app.exception_handler(R2NotConfiguredError)
async def r2_not_configured_handler(_request: Request, error: R2NotConfiguredError):
    return JSONResponse(status_code=503, content={"detail": str(error)})


app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.CORS_ORIGINS.split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    # Lets browsers skip the extra permission request before each signed-in call.
    max_age=7200,
    expose_headers=["Location", "Tus-Resumable", "Upload-Offset", "stream-media-id"],
)


@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "primax-api",
        "season_theme": settings.SEASON_THEME,
        "token": "$PRIMAX",
    }


@app.get("/ready", tags=["Health"])
def readiness_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError as error:
        raise HTTPException(status_code=503, detail="Database is unavailable") from error
    return {"status": "ready", "service": "primax-api"}


app.include_router(films.router, prefix=settings.API_V1_PREFIX)
app.include_router(scripts.router, prefix=settings.API_V1_PREFIX)
app.include_router(creators.router, prefix=settings.API_V1_PREFIX)
app.include_router(auth.router, prefix=settings.API_V1_PREFIX)
app.include_router(studio.router, prefix=settings.API_V1_PREFIX)
app.include_router(social.router, prefix=settings.API_V1_PREFIX)
app.include_router(checkout.router, prefix=settings.API_V1_PREFIX)
app.include_router(webhooks.router, prefix=settings.API_V1_PREFIX)
