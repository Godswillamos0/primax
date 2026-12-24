# Primax

AI animated video and script marketplace. Writers list screenplays, directors license them and launch the finished film, and every sale is split automatically between the director, the scriptwriter and the platform.

## What is in the app

- **Cinema:** watch trailers, unlock films, buy 4K downloads and production packs
- **Scripts:** read watermarked previews and license screenplays (non-exclusive, exclusive or co-revenue share)
- **Creator Launchpad:** launch a film, attach its script, set prices, and track sales and payouts
- **Library:** unlocked films, licensed scripts, certificates and production packs

The frontend currently runs on mock data. It is not connected to the API yet.

## Run the frontend

React, TypeScript, Vite, Tailwind CSS, shadcn/ui-style components and Motion.

```
npm install
npm run dev
```

Opens on http://localhost:5173. Brand colours are set at the top of `src/index.css`.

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

The API runs on http://localhost:8000, with docs at `/docs`.
