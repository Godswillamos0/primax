from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import Base, SessionLocal, engine
from app.routers import checkout, creators, films, scripts, webhooks
from app.seed import seed_initial_data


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

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "primax-api",
        "season_theme": settings.SEASON_THEME,
        "token": "$PRIMAX",
    }


app.include_router(films.router, prefix=settings.API_V1_PREFIX)
app.include_router(scripts.router, prefix=settings.API_V1_PREFIX)
app.include_router(creators.router, prefix=settings.API_V1_PREFIX)
app.include_router(checkout.router, prefix=settings.API_V1_PREFIX)
app.include_router(webhooks.router, prefix=settings.API_V1_PREFIX)
