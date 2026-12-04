from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class MatiereBase(BaseModel):
    nom: str = Field(min_length=2, max_length=150)
    coefficient: Decimal = Field(gt=0, max_digits=5, decimal_places=2)


class MatiereCreate(MatiereBase):
    pass


class MatiereUpdate(BaseModel):
    nom: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
    )
    coefficient: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=5,
        decimal_places=2,
    )


class MatiereResponse(MatiereBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
