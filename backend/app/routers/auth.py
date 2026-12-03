from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, verify_password
from app.database import get_db
from app.models.utilisateur import Utilisateur
from app.schemas.auth import LoginRequest, TokenResponse


router = APIRouter(
    prefix="/auth",
    tags=["Authentification"],
)


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Connexion de l'administrateur",
)
def login(
    donnees: LoginRequest,
    db: Annotated[Session, Depends(get_db)],
) -> TokenResponse:
    """Verifye idantifyan administratè a epi kreye yon token JWT."""

    utilisateur = db.scalar(
        select(Utilisateur).where(
            Utilisateur.email == donnees.email
        )
    )

    if utilisateur is None or not verify_password(
        donnees.password,
        utilisateur.mot_de_passe_hache,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Adresse e-mail ou mot de passe incorrect.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(
        subject=utilisateur.email
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
    )
