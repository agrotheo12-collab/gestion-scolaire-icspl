from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.dependencies import CurrentUser
from app.database import get_db
from app.models import Matiere
from app.schemas.matiere import (
    MatiereCreate,
    MatiereResponse,
    MatiereUpdate,
)


router = APIRouter(
    prefix="/matieres",
    tags=["Matieres"],
)


@router.get(
    "",
    response_model=list[MatiereResponse],
    summary="Lister toutes les matières",
)
def lister_matieres(
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    return db.scalars(select(Matiere).order_by(Matiere.nom)).all()


@router.post(
    "",
    response_model=MatiereResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Créer une matière",
)
def creer_matiere(
    donnees: MatiereCreate,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    matiere_existante = db.scalar(
        select(Matiere).where(Matiere.nom == donnees.nom)
    )

    if matiere_existante:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Une matière portant ce nom existe déjà.",
        )

    nouvelle_matiere = Matiere(**donnees.model_dump())
    db.add(nouvelle_matiere)

    try:
        db.commit()
        db.refresh(nouvelle_matiere)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de créer cette matière : conflit de données.",
        )

    return nouvelle_matiere


@router.get(
    "/{matiere_id}",
    response_model=MatiereResponse,
    summary="Consulter une matière",
)
def obtenir_matiere(
    matiere_id: int,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    matiere = db.get(Matiere, matiere_id)

    if matiere is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Matière introuvable.",
        )

    return matiere


@router.put(
    "/{matiere_id}",
    response_model=MatiereResponse,
    summary="Modifier une matière",
)
def modifier_matiere(
    matiere_id: int,
    donnees: MatiereUpdate,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    matiere = db.get(Matiere, matiere_id)

    if matiere is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Matière introuvable.",
        )

    modifications = donnees.model_dump(exclude_unset=True)

    if not modifications:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Aucune donnée à modifier.",
        )

    if any(valeur is None for valeur in modifications.values()):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Les champs ne peuvent pas être nuls.",
        )

    for champ, valeur in modifications.items():
        setattr(matiere, champ, valeur)

    try:
        db.commit()
        db.refresh(matiere)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de modifier cette matière : conflit de données.",
        )

    return matiere


@router.delete(
    "/{matiere_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Supprimer une matière",
)
def supprimer_matiere(
    matiere_id: int,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    matiere = db.get(Matiere, matiere_id)

    if matiere is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Matière introuvable.",
        )

    if matiere.notes:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de supprimer une matière qui possède des notes.",
        )

    db.delete(matiere)
    db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)
