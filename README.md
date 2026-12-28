# Open-Agentic-Web (SFlyra Labs)

This `main` branch combines both feature branches into one repository:

- **Frontend** (from `feat/frontend-ui`): Next.js 16 + React 19 + Tailwind CSS v4 at the repository root (`src/`, `public/`).
- **Backend** (from `feat/sflyra-backend-agent-network`): FastAPI + SQLite API in `backend/`.
- **Agent Network** (from `feat/sflyra-backend-agent-network`): Agent manifests, tools, and runtime in `agent-network/`.

Feature branches remain separate for branch-wise development.

## Run Frontend

```bash
npm install
npm run dev
```

Frontend runs at `http://localhost:3000`.

## Run Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate | macOS/Linux: source .venv/bin/activate
pip install "fastapi>=0.115,<1.0" "uvicorn[standard]>=0.34,<1.0" "python-dotenv>=1.0,<2.0" "httpx>=0.28,<1.0"
uvicorn main:app --reload --port 8000
```

Backend runs at `http://localhost:8000` (API docs at `http://localhost:8000/docs`).
