
import re
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ServiceResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    name: str
    description: str
    starting_price: int
    currency: Literal["USD"] = "USD"
    timeline: str
    tags: list[str]


class ServicesListResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    services: list[ServiceResponse]
    total: int


class QuoteRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    customer_name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=254)
    service_id: str = Field(min_length=2, max_length=100)
    project_description: str = Field(min_length=10, max_length=3000)
    budget: str | None = Field(default=None, max_length=100)
    timeline: str | None = Field(default=None, max_length=100)

    @field_validator(
        "customer_name",
        "email",
        "service_id",
        "project_description",
        mode="before",
    )
    @classmethod
    def strip_required_strings(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("budget", "timeline", mode="before")
    @classmethod
    def strip_optional_strings(cls, value):
        if isinstance(value, str):
            value = value.strip()
            return value or None
        return value

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", value):
            raise ValueError("Enter a valid email address.")
        return value


class QuoteResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    quote_id: str
    status: Literal["pending"]
    message: str
    created_at: datetime
