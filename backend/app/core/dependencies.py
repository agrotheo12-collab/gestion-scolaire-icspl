from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.database import get_db
from app.models.utilisateur import Utilisateur


bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer_scheme),
    ],
    db: Annotated[Session, Depends(get_db)],
) -> Utilisateur:
    """Idantifye administratè a apati token JWT li."""

    unauthorized_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentification invalide.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if credentials is None:
        raise unauthorized_exception

    try:
        payload = decode_access_token(credentials.credentials)
        email = payload.get("sub")

        if not isinstance(email, str) or not email:
            raise unauthorized_exception

    except jwt.InvalidTokenError:
        raise unauthorized_exception

    utilisateur = db.scalar(
        select(Utilisateur).where(Utilisateur.email == email)
    )

    if utilisateur is None:
        raise unauthorized_exception

    return utilisateur


CurrentUser = Annotated[
    Utilisateur,
    Depends(get_current_user),
]
