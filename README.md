# Primax

AI animated video and script marketplace. Writers list screenplays, directors license them and launch the finished film, and every sale is split automatically between the director, the scriptwriter and the platform.

## What is in the app

- **Cinema:** watch trailers, unlock films, buy 4K downloads and production packs
- **Scripts:** read watermarked previews and license screenplays (non-exclusive, exclusive or co-revenue share)
- **Creator Launchpad:** launch a film, attach its script, set prices, and track sales and payouts
- **Launch a script:** `/scripts/new` reads the PDF, counts its pages and makes the watermarked preview in the writer's browser. Interrupted launches are kept as drafts
- **Edit profile:** `/profile/edit` for pictures, bio, specialties and links. Films and scripts are edited, hidden or shown again from the Launchpad
- **Library:** unlocked films, licensed scripts, certificates and production packs

The frontend loads films, scripts, creators and account data from the FastAPI backend. Authentication, bookmarks, follows, comments, notifications, library access, checkout sessions and gifts use the API.

## Run the frontend

React, TypeScript, Vite, Tailwind CSS, shadcn/ui-style components and Motion.

```
npm install
npm run dev
```

Opens on http://localhost:5173. Brand colours are set at the top of `src/index.css`.
Production builds use `https://primax.onrender.com/api/v1` by default; override it with `VITE_API_BASE_URL` if needed. Local Vite development proxies `/api` to `http://127.0.0.1:8000`.
Client-side routes include `/films/:slug`, `/creators/:username`, `/scripts/:slug`, `/library`, `/dashboard`, `/scripts/new`, and `/profile/edit`. Production static hosting must rewrite unknown paths to `/index.html` so direct links and browser refreshes load the app. Catalog and signed-in account data refresh when a user returns to the tab or revisits a catalog screen after 30 seconds, without continuous polling. The last catalog is kept in the browser and shown at once on the next visit while a fresh copy loads.

For a Render Static Site, add a rewrite rule in **Redirects/Rewrites**: source `/*`, destination `/index.html`, action **Rewrite**. For the API web service, use `/health` as Render's health-check path; it verifies the API process without waking a scale-to-zero database. `/ready` runs a database query and is intended for manual or occasional checks, not frequent health probes. Run `python backend/audit_catalog_assets.py` from the repository root to read-only check that published film images and videos exist in the configured R2 bucket or are ready in Cloudflare Stream. It exits with status 1 and lists any missing assets.

## Payments

Buyers pay in USDC, USDT or SOL by scanning a Solana Pay QR code. Prices are stored in US dollars: USDC and USDT are charged one to one, SOL at the live rate.

Copy `.env.example` to `.env`, set the values and restart the dev server:

| Variable | What it does |
| --- | --- |
| `VITE_SOLANA_NETWORK` | `devnet` for testing (default), `mainnet-beta` for real payments |
| `VITE_SOLANA_RECIPIENT` | Public address of the wallet that receives payments |
| `VITE_SOLANA_RPC_URL` | RPC endpoint. Use your own provider on mainnet |

With no wallet set, `npm run dev` runs checkout in demo mode and no money moves.

Payments are confirmed in the browser for now. Before selling real content, the API must check each payment itself and pay out the splits.

## Run the backend

FastAPI, PostgreSQL and Redis. Needs Docker.

```
docker compose up --build
```

The API runs on http://localhost:8000, with docs at `/docs`. `CORS_ORIGINS` must include the frontend site origin (for example, `https://primaxlive.xyz`); set it in the Render service environment if overriding the default. Set a private `JWT_SECRET` before deployment. `ENABLE_DEMO_AUTH` is off by default; only enable it for local development to allow the `X-Demo-User` test header.

Checkout and gift orders remain pending until a configured payment provider sends a verified webhook. Media playback and uploads also require real Cloudflare R2/Stream credentials and storage configuration; placeholder defaults are for development only.

### Neon PostgreSQL

Set `DATABASE_URL` in the backend host's secret environment to the Neon **pooled** connection string, with `sslmode=require` and `channel_binding=require`. The backend accepts Neon’s `postgresql://` URL and uses the Psycopg 3 SQLAlchemy driver. For local Docker Compose, copy `backend/.env.example` to the repository root as `.env` and set `DATABASE_URL` there; without it, Compose uses its local PostgreSQL container. The API creates missing tables on startup.

### Cloudflare R2

Copy `backend/.env.example` to the repository root as `.env` for local Docker Compose, or set the same variables in your backend host's secret environment. Create an R2 API token with object read/write access for the `primax` bucket and set its access key ID and secret; never put these credentials in frontend variables or commit them.

The backend issues short-lived S3-compatible presigned URLs for R2 image and private file uploads. Film masters and trailers are uploaded to Cloudflare Stream instead. Configure the R2 bucket's CORS policy to allow the browser frontend origin (for example, `https://primaxlive.xyz`), `PUT`, `GET`, and `HEAD` methods, and the `Content-Type` request header. The API host (`https://primax.onrender.com`) is not the upload page's browser origin.

### Cloudflare Stream

Film masters and optional trailers upload directly to Cloudflare Stream using resumable TUS uploads; Stream encodes them for HLS playback. Configure `STREAM_ACCOUNT_ID`, `STREAM_API_TOKEN` (with Stream Read and Edit permissions), and `STREAM_CUSTOMER_DOMAIN` in the backend environment. The customer domain is the playback hostname shown in Cloudflare Stream, such as `customer-<code>.cloudflarestream.com`. The API token stays on the backend and must not be exposed as a frontend variable. Stream uploads are made private and signed playback tokens are issued only after the API's purchase/access check. Videos are published after Stream reports encoding is ready.
