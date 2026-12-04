from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class EleveBase(BaseModel):
    nom: str = Field(min_length=2, max_length=100)
    prenom: str = Field(min_length=2, max_length=100)
    date_naissance: date
    sexe: str = Field(pattern="^(M|F)$")
    classe_id: int = Field(gt=0)


class EleveCreate(EleveBase):
    pass


class EleveUpdate(BaseModel):
    nom: str | None = Field(default=None, min_length=2, max_length=100)
    prenom: str | None = Field(default=None, min_length=2, max_length=100)
    date_naissance: date | None = None
    sexe: str | None = Field(default=None, pattern="^(M|F)$")
    classe_id: int | None = Field(default=None, gt=0)


class EleveResponse(EleveBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    matricule: str


class LigneReleve(BaseModel):
    matiere_id: int
    matiere: str
    coefficient: Decimal
    note: Decimal


class ReleveResponse(BaseModel):
    eleve: EleveResponse
    notes: list[LigneReleve]
    total_coefficients: Decimal
    moyenne_ponderee: Decimal
