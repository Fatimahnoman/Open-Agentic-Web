
"""SFlyra Labs FastAPI backend."""

import os
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware

from models import (
    QuoteRequest,
    QuoteResponse,
    ServiceResponse,
    ServicesListResponse,
)
from services import (
    IdempotencyConflict,
    get_service_by_id,
    get_services,
    init_db,
    save_quote,
)


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))
# Basic per-IP rate limiting for quote submissions.
RATE_LIMIT = 5
RATE_WINDOW = 600  # 10 minutes

_hits: dict[str, deque] = defaultdict(deque)


def check_rate(request: Request) -> None:
    now = time.monotonic()

    client_ip = (
        request.client.host
        if request.client
        else "unknown"
    )

    hits = _hits[client_ip]

    # Remove expired requests.
    while hits and now - hits[0] >= RATE_WINDOW:
        hits.popleft()

    if len(hits) >= RATE_LIMIT:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "code": "rate_limited",
                "message": "Too many quote requests. Please try again later.",
            },
        )

    hits.append(now)

def configured_origins() -> list[str]:
    raw_origins = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    )

    return [
        origin.strip().rstrip("/")
        for origin in raw_origins.split(",")
        if origin.strip()
    ]


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="SFlyra Labs API",
    description="Business services and project quote request API.",
    version="1.0.0",
    lifespan=lifespan,
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=configured_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept", "Authorization", "Idempotency-Key"],
)


@app.get("/", tags=["system"])
def root():
    return {
        "agency": "SFlyra Labs",
        "message": "Welcome to the SFlyra Labs API",
        "docs": "/docs",
        "version": app.version,
    }


@app.get("/health", tags=["system"])
def health_check():
    return {"status": "healthy"}


@app.get(
    "/api/services",
    response_model=ServicesListResponse,
    tags=["services"],
)
def list_services():
    services = get_services()

    return {
        "services": services,
        "total": len(services),
    }


@app.get(
    "/api/services/{service_id}",
    response_model=ServiceResponse,
    tags=["services"],
)
def service_details(service_id: str):
    service = get_service_by_id(service_id)

    if service is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "code": "service_not_found",
                "message": "The requested service does not exist.",
            },
        )

    return service


@app.post(
    "/api/quotes",
    response_model=QuoteResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["quotes"],
)
def create_quote(
    quote: QuoteRequest,
    request: Request,
    idempotency_key: str | None = Header(
        default=None,
        min_length=8,
        max_length=100,
    ),
):
    service = get_service_by_id(quote.service_id)

    if service is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "code": "service_not_found",
                "message": "The selected service does not exist.",
            },
        )
    check_rate(request)
    try:
        result = save_quote(
            request_data=quote.model_dump(),
            service=service,
            idempotency_key=idempotency_key,
        )
    except IdempotencyConflict:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "idempotency_conflict",
                "message": "This key was already used for a different request.",
            },
        )

    return result
