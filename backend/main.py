import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from models import (
    QuoteRequest,
    QuoteResponse,
    ServiceResponse,
    ServicesListResponse,
)
from services import (
    get_service_by_id,
    get_services,
    init_db,
    save_quote,
)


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


allowed_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:3000,http://localhost:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in allowed_origins],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.get("/")
def root():
    return {
        "agency": "SFlyra Labs",
        "message": "Welcome to the SFlyra Labs API",
        "docs": "/docs",
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/api/services", response_model=ServicesListResponse)
def list_services():
    return {
        "agency": "SFlyra Labs",
        "currency": "USD",
        "updated_at": "2026-12-20",
        "services": get_services(),
    }


@app.get("/api/services/{service_id}", response_model=ServiceResponse)
def service_details(service_id: str):
    service = get_service_by_id(service_id)

    if service is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Service not found.",
        )

    return service


@app.post(
    "/api/quotes",
    response_model=QuoteResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_quote(quote: QuoteRequest):
    service = get_service_by_id(quote.service_id)

    if service is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="The selected service does not exist.",
        )

    result = save_quote(quote.model_dump())

    return {
        "message": "Your quote request has been registered successfully.",
        "quote_id": result["id"],
        "status": result["status"],
        "created_at": result["created_at"],
    }
