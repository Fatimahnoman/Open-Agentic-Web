
"""Service catalog and SQLite persistence for SFlyra Labs."""

import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def _default_db_path() -> str:
    # Vercel serverless filesystem is read-only except /tmp, and /tmp is ephemeral.
    # Use /tmp by default on Vercel so the API boots; set DATABASE_PATH to a
    # persistent database path/service for durable quote storage.
    if os.getenv("VERCEL"):
        return "/tmp/quotes_v2.db"
    return "data/quotes_v2.db"


_configured_db_path = Path(os.getenv("DATABASE_PATH", _default_db_path()))

DB_PATH = (
    _configured_db_path
    if _configured_db_path.is_absolute()
    else BASE_DIR / _configured_db_path
)


SERVICE_CATALOG = [
    {
        "id": "premium-web-experience",
        "name": "Premium Web Experience",
        "description": "High-conversion marketing sites and product pages with 3D visuals, motion, and brand-grade polish.",
        "starting_price": 1800,
        "currency": "USD",
        "timeline": "1–2 weeks",
        "tags": ["Next.js", "Tailwind", "Motion"],
    },
    {
        "id": "full-stack-product-build",
        "name": "Full-Stack Product Build",
        "description": "End-to-end web apps with auth, dashboards, APIs, and production-ready architecture.",
        "starting_price": 3500,
        "currency": "USD",
        "timeline": "3–5 weeks",
        "tags": ["TypeScript", "Node", "Postgres"],
    },
    {
        "id": "ai-agentic-systems",
        "name": "AI & Agentic Systems",
        "description": "Agent-ready interfaces, tool use, BYOK chat, and safe human-confirmed workflows.",
        "starting_price": 4500,
        "currency": "USD",
        "timeline": "3–6 weeks",
        "tags": ["Agents", "RAG", "Tooling"],
    },
    {
        "id": "automation-integrations",
        "name": "Automation & Integrations",
        "description": "Connect your stack, automate ops, and ship reliable workflows that save real hours.",
        "starting_price": 2200,
        "currency": "USD",
        "timeline": "1–3 weeks",
        "tags": ["APIs", "Webhooks", "CRM"],
    },
    {
        "id": "mvp-sprint",
        "name": "MVP Sprint",
        "description": "From idea to launch-ready MVP with sharp scope, rapid iteration, and measurable outcomes.",
        "starting_price": 2800,
        "currency": "USD",
        "timeline": "2–4 weeks",
        "tags": ["Strategy", "UX", "Build"],
    },
    {
        "id": "ux-audit-revamp",
        "name": "UX Audit & Revamp",
        "description": "Audit your product, fix friction, and upgrade the UI into a premium, trustworthy experience.",
        "starting_price": 1200,
        "currency": "USD",
        "timeline": "5–10 days",
        "tags": ["UX", "UI", "CRO"],
    },
]


@contextmanager
def get_connection():
    """Open a database connection and always close it."""
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)

    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")

    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def init_db() -> None:
    """Initialize the active quote database without modifying old databases."""
    with get_connection() as connection:
        connection.execute("PRAGMA journal_mode = WAL")

        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS quotes (
                quote_id TEXT PRIMARY KEY,
                customer_name TEXT NOT NULL,
                email TEXT NOT NULL,
                service_id TEXT NOT NULL,
                service_name TEXT NOT NULL,
                project_description TEXT NOT NULL,
                budget TEXT,
                timeline TEXT,
                status TEXT NOT NULL DEFAULT 'pending',
                created_at TEXT NOT NULL
            )
            """
        )

        connection.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_quotes_created_at
            ON quotes(created_at)
            """
        )

        columns = {
            row["name"]
            for row in connection.execute("PRAGMA table_info(quotes)")
        }

        if "idempotency_key" not in columns:
            connection.execute(
                "ALTER TABLE quotes ADD COLUMN idempotency_key TEXT"
            )

        connection.execute(
            """
            CREATE UNIQUE INDEX IF NOT EXISTS idx_quotes_idem
            ON quotes(idempotency_key)
            """
        )


def get_services() -> list[dict]:
    """Return copies so callers cannot modify the canonical catalog."""
    return [
        {**service, "tags": service["tags"].copy()}
        for service in SERVICE_CATALOG
    ]


def get_service_by_id(service_id: str) -> dict | None:
    """Find a service by its ID."""
    for service in SERVICE_CATALOG:
        if service["id"] == service_id:
            return {**service, "tags": service["tags"].copy()}

    return None


class IdempotencyConflict(Exception):
    """Raised when an idempotency key is reused with different request data."""


_IDEMPOTENCY_FIELDS = (
    "customer_name",
    "email",
    "service_id",
    "project_description",
    "budget",
    "timeline",
)


def save_quote(
    *,
    request_data: dict,
    service: dict,
    idempotency_key: str | None = None,
) -> dict:
    """Save a quote once and return the original receipt on an identical retry."""
    quote_id = str(uuid4())
    created_at = datetime.now(timezone.utc).isoformat()
    values = [
        request_data.get("customer_name"),
        request_data.get("email"),
        service["id"],
        request_data.get("project_description"),
        request_data.get("budget"),
        request_data.get("timeline"),
    ]

    try:
        with get_connection() as connection:
            connection.execute(
                """
                INSERT INTO quotes (
                    quote_id,
                    customer_name,
                    email,
                    service_id,
                    project_description,
                    budget,
                    timeline,
                    service_name,
                    status,
                    created_at,
                    idempotency_key
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)
                """,
                (
                    quote_id,
                    *values,
                    service["name"],
                    created_at,
                    idempotency_key,
                ),
            )
    except sqlite3.IntegrityError:
        if idempotency_key is None:
            raise

        with get_connection() as connection:
            existing = connection.execute(
                "SELECT * FROM quotes WHERE idempotency_key = ?",
                (idempotency_key,),
            ).fetchone()

        if existing is None:
            raise

        if [existing[field] for field in _IDEMPOTENCY_FIELDS] != values:
            raise IdempotencyConflict(
                "This idempotency key was already used for different request data."
            )

        return {
            "quote_id": existing["quote_id"],
            "status": existing["status"],
            "message": "Your quote request has been received.",
            "created_at": existing["created_at"],
        }

    return {
        "quote_id": quote_id,
        "status": "pending",
        "message": "Your quote request has been received.",
        "created_at": created_at,
    }
