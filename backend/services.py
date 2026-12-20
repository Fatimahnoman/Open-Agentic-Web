import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DB_PATH = DATA_DIR / "quotes.db"

SERVICES = [
    {
        "id": "agentic-web-hub",
        "name": "Agentic Website & Manifest Engineering",
        "category": "Agentic Web",
        "summary": "Spec-compliant agentic web hubs with browser runtime, action bridges, and CORS-ready manifests.",
        "starting_price_usd": 1500,
        "typical_timeline": "1–2 weeks",
        "tech_stack": ["Next.js", "TypeScript", "HOCON", "MCP", "Vercel"],
    },
    {
        "id": "a2a-concierge",
        "name": "Cross-Site Agent-to-Agent Concierge",
        "category": "Multi-Agent Systems",
        "summary": "Connected agentic websites that discover, compare, and coordinate services across trusted partner networks.",
        "starting_price_usd": 2200,
        "typical_timeline": "2–3 weeks",
        "tech_stack": [".network.json", "Bridge SDK", "FastAPI", "BYOK"],
    },
    {
        "id": "rag-workflow-api",
        "name": "Custom AI Copilots & Tool-Calling APIs",
        "category": "Backend AI",
        "summary": "Custom AI copilots and backend APIs with retrieval, structured tools, and controlled workflows.",
        "starting_price_usd": 1800,
        "typical_timeline": "2 weeks",
        "tech_stack": ["FastAPI", "Pydantic", "Python", "OpenRouter/Otari"],
    },
    {
        "id": "vision-pipeline",
        "name": "Computer Vision & Gesture/Edge Prototypes",
        "category": "Applied AI",
        "summary": "Computer vision prototypes for gesture recognition, visual analysis, and edge deployment.",
        "starting_price_usd": 2500,
        "typical_timeline": "3–4 weeks",
        "tech_stack": ["Python", "MediaPipe", "TensorFlow/Keras", "ONNX"],
    },
    {
        "id": "commerce-ai-store",
        "name": "AI-Assisted Storefronts & Growth Automation",
        "category": "Commerce",
        "summary": "AI-assisted e-commerce storefronts and automation for store operations and growth.",
        "starting_price_usd": 1200,
        "typical_timeline": "1–2 weeks",
        "tech_stack": ["Next.js", "Shopify", "SEO Automation", "Webhooks"],
    },
    {
        "id": "discovery-sprint",
        "name": "Architecture Audit & Discovery Sprint",
        "category": "Advisory",
        "summary": "A focused review of architecture, security, integrations, and technical requirements.",
        "starting_price_usd": 600,
        "typical_timeline": "3–5 days",
        "tech_stack": ["System Design", "Threat/CORS Review", "Specification Documents"],
    },
]


def init_db():
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    with sqlite3.connect(DB_PATH) as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS quotes (
                id TEXT PRIMARY KEY,
                customer_name TEXT NOT NULL,
                email TEXT NOT NULL,
                company TEXT,
                service_id TEXT NOT NULL,
                budget_usd REAL,
                timeline TEXT,
                project_description TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                created_at TEXT NOT NULL
            )
        """)
        connection.commit()


def get_services():
    return SERVICES


def get_service_by_id(service_id: str):
    return next(
        (service for service in SERVICES if service["id"] == service_id),
        None
    )


def save_quote(quote_data: dict):
    quote_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()

    with sqlite3.connect(DB_PATH) as connection:
        connection.execute("""
            INSERT INTO quotes (
                id, customer_name, email, company, service_id,
                budget_usd, timeline, project_description,
                status, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            quote_id,
            quote_data["customer_name"],
            quote_data["email"],
            quote_data.get("company"),
            quote_data["service_id"],
            quote_data.get("budget_usd"),
            quote_data.get("timeline"),
            quote_data["project_description"],
            "pending",
            created_at,
        ))
        connection.commit()

    return {
        "id": quote_id,
        "status": "pending",
        "created_at": created_at,
    }
