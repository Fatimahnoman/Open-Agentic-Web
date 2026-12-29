# SFlyra Labs — Agent-Ready Service Provider (Site 1)

A clean, minimal **Next.js 16** hub designed exclusively for other agents. It exposes a live, machine-readable service catalog from FastAPI and a gated quote-submission API — with **no direct user chat UI**.

## What this site exposes

- `GET /api/services` — live service catalog (name, description, starting price, timeline, tags)
- `POST /api/quotes` — human/partner-gated quote submission with `Idempotency-Key` and SQLite persistence
- Discovery / protocol assets (served from `public/`, untouched):
  `/agent-manifest.json`, `/sflyra_labs.network.json`, `/sflyra_labs.hocon`, `/site-actions.js`, `/site-config.json`, `/links.json`, `/bridge/*`, `/runtime/*`, plus `.well-known/*` in `agent-network/`
- **3 website actions** (`get_services`, `get_service`, `submit_quote_request`) declared in `public/site-actions.js` and `public/agent-manifest.json`

The page itself shows a sleek header with a green **Agent Provider Ready • 3 actions exposed** pill, a compact hero, the live Services Grid, and a read-only **Incoming Agent Activity** strip with `Clear`.

## Run locally

### 1. Backend (FastAPI on `http://localhost:8000`)

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000
```

Docs: `http://localhost:8000/docs` · Health: `http://localhost:8000/health`

### 2. Frontend (Next.js on `http://localhost:3000`)

```powershell
npm install        # first time only
npm run dev
```

`predev` / `prebuild` run `scripts/sync-agent-runtime.mjs` to copy the `agent-network` runtime and discovery assets into `public/`.

## Deploy to Vercel

### 1. Backend (`backend/` — FastAPI on Vercel)

Create a **separate** Vercel project with **Root Directory: `backend`**. Vercel's FastAPI preset auto-detects the existing `main.py:app` ASGI entrypoint; `backend/vercel.json` pins `framework: fastapi` and excludes local/test files from the function bundle — no route, CORS, or quote logic was changed.

Set these environment variables in the backend Vercel project:
- `CORS_ORIGINS` = `https://your-frontend.vercel.app` (comma-separated if you also need `http://localhost:3000`). CORS already allows `GET`, `POST`, `OPTIONS` and the `Idempotency-Key` header.
- `DATABASE_PATH` (optional) — on Vercel the app defaults to `/tmp/quotes_v2.db` (read/write but **ephemeral** across serverless invocations). For durable quote storage, point this to a persistent database service.

Note: Vercel serverless functions have an ephemeral filesystem and per-instance in-memory rate limiting; for production-grade persistence/rate limiting use a hosted database (e.g. Turso/libSQL) and shared store.

### 2. Frontend (`main/` — Next.js on Vercel)

Import this folder into Vercel with **Root Directory: `main`**. `vercel.json` pins `framework: nextjs`, `buildCommand: npm run build`, and `outputDirectory: .next`.

Add the environment variable in **Vercel → Project Settings → Environment Variables**:
- `NEXT_PUBLIC_API_BASE_URL` = your deployed backend origin (e.g. `https://open-agentic-api.vercel.app`)

Deploy. During `prebuild`, `scripts/prepare-vercel.mjs` writes that origin into the generated `public/site-config.json` so partner agents executing `site-actions.js` call the deployed API instead of `localhost`. `next.config.ts` adds CORS headers on discovery/protocol assets so cross-site partner agents (`allowed_peers`) can read manifests and runtime modules from the Vercel origin.

If `NEXT_PUBLIC_API_BASE_URL` is not set, the UI falls back to the bundled catalog with an amber "Backend unreachable" notice; committed `public/site-config.json` stays on `http://localhost:8000` for local development.

## Checks

```powershell
npx tsc --noEmit
npm run lint
npm run build
```
