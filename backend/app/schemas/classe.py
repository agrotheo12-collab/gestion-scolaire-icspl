from pydantic import BaseModel, ConfigDict, Field


class ClasseBase(BaseModel):
    nom: str = Field(min_length=2, max_length=100)
    annee_scolaire: str = Field(min_length=4, max_length=20)


class ClasseCreate(ClasseBase):
    pass


class ClasseUpdate(ClasseBase):
    nom: str | None = Field(default=None, min_length=2, max_length=100)
    annee_scolaire: str | None = Field(
        default=None,
        min_length=4,
        max_length=20,
    )


class ClasseResponse(ClasseBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
