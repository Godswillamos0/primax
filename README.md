# Primax

AI animated video and script marketplace. Writers list screenplays, directors license them and launch the finished film, and every sale is split automatically between the director, the scriptwriter and the platform.

## What is in the app

- **Cinema:** watch trailers, unlock films, buy 4K downloads and production packs
- **Scripts:** read watermarked previews and license screenplays (non-exclusive, exclusive or co-revenue share)
- **Creator Launchpad:** launch a film, attach its script, set prices, and track sales and payouts
- **Library:** unlocked films, licensed scripts, certificates and production packs

The frontend loads films, scripts, creators and account data from the FastAPI backend. Authentication, bookmarks, follows, comments, notifications, library access, checkout sessions and gifts use the API.

## Run the frontend

React, TypeScript, Vite, Tailwind CSS, shadcn/ui-style components and Motion.

```
npm install
npm run dev
```

Opens on http://localhost:5173. Brand colours are set at the top of `src/index.css`.
For a separate API host, set `VITE_API_BASE_URL` to its `/api/v1` URL. Local Vite development proxies `/api` to `http://127.0.0.1:8000`.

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

The API runs on http://localhost:8000, with docs at `/docs`. Configure `CORS_ORIGINS` for the frontend origin and set a private `JWT_SECRET` before deployment. `ENABLE_DEMO_AUTH` is off by default; only enable it for local development to allow the `X-Demo-User` test header.

Checkout and gift orders remain pending until a configured payment provider sends a verified webhook. Media playback and uploads also require real Cloudflare R2/Stream credentials and storage configuration; placeholder defaults are for development only.

### Neon PostgreSQL

Set `DATABASE_URL` in the backend host's secret environment to the Neon **pooled** connection string, with `sslmode=require` and `channel_binding=require`. The backend accepts Neon’s `postgresql://` URL and uses the Psycopg 3 SQLAlchemy driver. For local Docker Compose, copy `backend/.env.example` to the repository root as `.env` and set `DATABASE_URL` there; without it, Compose uses its local PostgreSQL container. The API creates missing tables on startup.

### Cloudflare R2

Copy `backend/.env.example` to the repository root as `.env` for local Docker Compose, or set the same variables in your backend host's secret environment. Create an R2 API token with object read/write access for the `primax` bucket and set its access key ID and secret; never put these credentials in frontend variables or commit them.

The backend issues short-lived S3-compatible presigned URLs for browser uploads and private downloads. New uploads use the `video/`, `images/`, and `scripts/` prefixes. Configure the bucket's CORS policy to allow your frontend origin, `PUT`, `GET`, and `HEAD` methods, and the `Content-Type` request header so browser uploads can reach the signed URLs.

R2 stores the original video files; it does not transcode them into HLS. The current playback endpoint still requires a separately configured Cloudflare Stream asset for playable HLS video.
