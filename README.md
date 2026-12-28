# SFlyra Labs — Open Agentic Web (Integrated `main`)

A unified **Next.js 16 frontend**, **FastAPI + SQLite backend**, and **in-browser `agent-network` runtime** with real BYOK AI chat and human-confirmed quote submission.

## Architecture

- **`agent-network/`** — Source of the browser agent runtime (`boot`, `engine`, `llm`, `actions`, `trace`, CRUSE UI) plus `agent-manifest.json`, `sflyra_labs.network.json`, `site-actions.js`, and `site-config.json`.
- **`scripts/sync-agent-runtime.mjs`** — Copies the runtime and manifest/site-action files into **`public/`** on `predev` and `prebuild` (run `npm run sync:runtime` manually after editing `agent-network/`).
  - They are served as static native ES modules from `http://localhost:3000/runtime/...` so `originUrl === location.origin` (same-origin action transport) and relative `import.meta.url` fetches (`./site-config.json`) work without bundler rewriting.
- **`src/components/AgentChat.tsx`** — Mounts the real runtime (`boot(host, { originUrl, sandboxWorkerUrl })`) via native `import()`, overrides `engine.onActionConfirm` after `boot()` with React `ConfirmModal`, syncs `SettingsModal` BYOK keys into `byok.js` storage, and streams runtime `TraceBus` events into the Live Agent Activity log.
- **`src/components/ConfirmModal.tsx`** — Shows the exact immutable action payload. `Cancel` (or `Escape`) resolves `false` (nothing is sent to the backend); `Confirm & Execute` resolves `true` and lets the runtime call `POST /api/quotes` from the browser with an `Idempotency-Key`.
- **`src/components/ServicesGrid.tsx`** — Fetches live catalog from `GET /api/services` (falls back to bundled catalog with an amber notice if the backend is offline).
- **`backend/`** — FastAPI app (`main.py`), `services.py`, `models.py`, SQLite WAL database at `backend/data/quotes_v2.db` (gitignored).
  - `GET /api/services`, `GET /api/services/{id}` — public service catalog.
  - `POST /api/quotes` — validates payload, enforces per-IP rate limit (5 per 10 min), honors `Idempotency-Key`, persists quote with `status = "pending"`.

## Run locally

### 1. Backend (FastAPI on `http://localhost:8000`)

```powershell
cd D:\Open-Agentic-Web\main\backend
python -m venv .venv            # first time only
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt # first time only
python -m uvicorn main:app --reload --port 8000
```

Docs: `http://localhost:8000/docs` · Health: `http://localhost:8000/health`

### 2. Frontend (Next.js on `http://localhost:3000`)

```powershell
cd D:\Open-Agentic-Web\main
npm install        # first time only
npm run dev
```

Open **`http://localhost:3000`** (or `http://127.0.0.1:3000` — both origins are allowed by backend CORS).

### 3. Add your BYOK API key

- Click **AI Settings** (or **Add API key to chat**) in the workspace card, or the navbar settings button.
- Choose **Otari** (default gateway `https://api.otari.ai/api/v1`, default model `alibaba/qwen3.8-flash`) or **OpenRouter** (`https://openrouter.ai/api/v1`, use a model id such as `openai/gpt-4o-mini` or a free model id), paste your API key, and click **Save settings**.
- Your key is stored **only in browser storage** (`localStorage` / `sessionStorage`) and sent only to the AI router you selected (`Authorization: Bearer …`). It is never sent to our FastAPI backend and is never committed to the repo.
- For Google Gemini, Groq, OpenAI, or custom routers, you can also expand **⚙ AI model settings** at the bottom of the chat card (saving there reloads the page and keeps your tab setup).

### 4. Try the flow

1. Ask: *"What services do you offer?"* — the agent calls `website_get_services` → `GET http://localhost:8000/api/services` and answers from live data. Activity log shows `READ` entries.
2. Ask: *"I want to request a quote for an AI agent, budget $5000, timeline 4 weeks. My name is … and email is …"* (or click **I want to request a quote.** and follow the agent's questions).
3. When the agent calls `submit_quote_request`, a **Human confirmation required** modal opens with the exact payload.
   - **Cancel / Esc:** tool returns `status: "cancelled"` to the model; **nothing** is posted to the backend.
   - **Confirm & Execute:** browser `POST`s to `/api/quotes` with `Idempotency-Key`; SQLite saves the row and Activity Log shows `quote_id` under `CONFIRMED`.

## Tests & checks

```powershell
# Backend tests
cd backend
.\.venv\Scripts\python.exe -m pytest tests -q

# Frontend checks
cd ..
npx tsc --noEmit
npm run lint
npm run build
```
