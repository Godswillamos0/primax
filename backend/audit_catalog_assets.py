"""Read-only audit of published film assets in the configured database and storage."""

from app.core.database import SessionLocal
from app.models.models import Film
from app.services.streaming import (
    extract_r2_video_key,
    get_stream_video_status,
    is_r2_video_asset,
    is_stream_configured,
)
from app.services.storage_r2 import object_exists


def _missing_assets(film: Film) -> list[str]:
    missing = []
    for label, key in (
        ("thumbnail", film.thumbnail_r2_key),
        ("poster", film.poster_r2_key),
    ):
        if not key or not object_exists(key):
            missing.append(label)

    if not film.stream_video_id:
        missing.append("video")
    elif is_r2_video_asset(film.stream_video_id):
        if not object_exists(extract_r2_video_key(film.stream_video_id)):
            missing.append("video")
    elif is_stream_configured():
        status = get_stream_video_status(film.stream_video_id)
        if not status["ready_to_stream"]:
            missing.append(f"video ({status['state']})")
    else:
        legacy_keys = (
            f"video/films/{film.id}/master.mp4",
            f"video/films/{film.slug}/master.mp4",
        )
        if not any(object_exists(key) for key in legacy_keys):
            missing.append("video")

    return missing


def main() -> int:
    with SessionLocal() as db:
        films = (
            db.query(Film)
            .filter(Film.status == "published")
            .order_by(Film.slug)
            .all()
        )
        findings = [(film.slug, _missing_assets(film)) for film in films]

    print(f"Audited {len(findings)} published films.")
    unhealthy = [(slug, assets) for slug, assets in findings if assets]
    for slug, assets in unhealthy:
        print(f"Missing or unready assets: {slug}: {', '.join(assets)}")
    if not unhealthy:
        print("All published film assets are present and ready.")
    return 1 if unhealthy else 0


if __name__ == "__main__":
    raise SystemExit(main())
