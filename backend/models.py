
import re
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ServiceResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    name: str
    category: str
    summary: str
    starting_price_usd: int
    typical_timeline: str
    tech_stack: list[str]


class ServicesListResponse(BaseModel):
    agency: str
    currency: str
    updated_at: str
    services: list[ServiceResponse]


class QuoteRequest(BaseModel):
    customer_name: str = Field(min_length=2, max_length=100)
    email: str = Field(max_length=254)
    company: Optional[str] = Field(default=None, max_length=150)
    service_id: str
    budget_usd: Optional[float] = Field(default=None, gt=0, le=10_000_000)
    timeline: Optional[str] = Field(default=None, max_length=100)
    project_description: str = Field(min_length=20, max_length=5000)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value):
        value = value.strip().lower()
        pattern = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"

        if not re.match(pattern, value):
            raise ValueError("Please provide a valid email address.")

        return value

    @field_validator("customer_name", "service_id", "project_description")
    @classmethod
    def strip_required_text(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("This field cannot be empty.")

        return value


class QuoteResponse(BaseModel):
    message: str
    quote_id: str
    status: str
    created_at: str
