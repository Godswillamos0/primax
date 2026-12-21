from datetime import datetime, timezone

from app.models.models import Script


def render_watermarked_preview_bytes(
    script: Script,
    viewer_username: str,
    viewer_ip: str,
) -> bytes:
    """
    Streams an on-the-fly watermarked Act 1 (3-5 page) screenplay sample
    stamped with the requesting viewer's username and IP to deter leaks.
    """
    stamp = f"@{viewer_username} · {viewer_ip} · PRIMAX PREVIEW · {datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%MZ')}"
    sample = f"""====================================================================
WATERMARK: {stamp}
====================================================================

{script.title.upper()}
Format: {script.format.upper()} | Genre: {script.genre} | {script.page_count} Pages
Logline: {script.logline}

--------------------------------------------------------------------
ACT I — PREVIEW SAMPLE (PAGES 1-3 OF {script.page_count})
[WATERMARK: {stamp}]
--------------------------------------------------------------------

EXT. OBSIDIAN RIDGE - DUSK

Silence. Then the faint scrape of magnetic boots against wet
volcanic glass.

[WATERMARK: {stamp}]

END OF PREVIEW — LICENSE FULL SCREENPLAY ON PRIMAX TO DOWNLOAD ALL {script.page_count} PAGES.
"""
    return sample.encode("utf-8")
