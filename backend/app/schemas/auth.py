from pydantic import BaseModel, ConfigDict, EmailStr, Field


class LoginRequest(BaseModel):
    """Données nécessaires à la connexion de l'administrateur."""

    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    password: str = Field(min_length=1, max_length=72)


class TokenResponse(BaseModel):
    """Réponse contenant le token d'authentification."""

    access_token: str
    token_type: str = "bearer"
