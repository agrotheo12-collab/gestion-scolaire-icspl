from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.dependencies import CurrentUser
from app.database import get_db
from app.models import Classe
from app.schemas.classe import ClasseCreate, ClasseResponse, ClasseUpdate


router = APIRouter(
    prefix="/classes",
    tags=["Classes"],
)


@router.get(
    "",
    response_model=list[ClasseResponse],
    summary="Lister toutes les classes",
)
def lister_classes(
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    return db.scalars(select(Classe).order_by(Classe.nom)).all()


@router.post(
    "",
    response_model=ClasseResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Créer une classe",
)
def creer_classe(
    donnees: ClasseCreate,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    classe_existante = db.scalar(
        select(Classe).where(Classe.nom == donnees.nom)
    )

    if classe_existante:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Une classe portant ce nom existe déjà.",
        )

    nouvelle_classe = Classe(**donnees.model_dump())
    db.add(nouvelle_classe)

    try:
        db.commit()
        db.refresh(nouvelle_classe)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de créer cette classe : conflit de données.",
        )

    return nouvelle_classe


@router.get(
    "/{classe_id}",
    response_model=ClasseResponse,
    summary="Consulter une classe",
)
def obtenir_classe(
    classe_id: int,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    classe = db.get(Classe, classe_id)

    if classe is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Classe introuvable.",
        )

    return classe


@router.put(
    "/{classe_id}",
    response_model=ClasseResponse,
    summary="Modifier une classe",
)
def modifier_classe(
    classe_id: int,
    donnees: ClasseUpdate,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    classe = db.get(Classe, classe_id)

    if classe is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Classe introuvable.",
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
        setattr(classe, champ, valeur)

    try:
        db.commit()
        db.refresh(classe)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de modifier cette classe : conflit de données.",
        )

    return classe


@router.delete(
    "/{classe_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Supprimer une classe",
)
def supprimer_classe(
    classe_id: int,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    classe = db.get(Classe, classe_id)

    if classe is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Classe introuvable.",
        )

    if classe.eleves:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de supprimer une classe qui contient des élèves.",
        )

    db.delete(classe)
    db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)
