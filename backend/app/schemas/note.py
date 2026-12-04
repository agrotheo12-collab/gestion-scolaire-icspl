from datetime import date as Date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class NoteBase(BaseModel):
    eleve_id: int = Field(gt=0)
    matiere_id: int = Field(gt=0)
    valeur: Decimal = Field(
        ge=0,
        le=100,
        max_digits=5,
        decimal_places=2,
    )


class NoteCreate(NoteBase):
    date: Date | None = None


class NoteUpdate(BaseModel):
    valeur: Decimal | None = Field(
        default=None,
        ge=0,
        le=100,
        max_digits=5,
        decimal_places=2,
    )
    date: Date | None = None


class NoteResponse(NoteBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    date: Date
