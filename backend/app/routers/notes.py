from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.dependencies import CurrentUser
from app.database import get_db
from app.models import Eleve, Matiere, Note
from app.schemas.note import NoteCreate, NoteResponse, NoteUpdate


router = APIRouter(
    prefix="/notes",
    tags=["Notes"],
)


@router.get(
    "",
    response_model=list[NoteResponse],
    summary="Lister les notes",
)
def lister_notes(
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
    eleve_id: int | None = Query(default=None, gt=0),
):
    requete = select(Note).order_by(Note.date.desc(), Note.id.desc())

    if eleve_id is not None:
        requete = requete.where(Note.eleve_id == eleve_id)

    return db.scalars(requete).all()


@router.post(
    "",
    response_model=NoteResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Enregistrer une note",
)
def creer_note(
    donnees: NoteCreate,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    eleve = db.get(Eleve, donnees.eleve_id)

    if eleve is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Élève introuvable.",
        )

    matiere = db.get(Matiere, donnees.matiere_id)

    if matiere is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Matière introuvable.",
        )

    note_existante = db.scalar(
        select(Note).where(
            Note.eleve_id == donnees.eleve_id,
            Note.matiere_id == donnees.matiere_id,
        )
    )

    if note_existante:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cet élève possède déjà une note dans cette matière.",
        )

    nouvelle_note = Note(**donnees.model_dump(exclude_none=True))
    db.add(nouvelle_note)

    try:
        db.commit()
        db.refresh(nouvelle_note)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible d'enregistrer cette note : conflit de données.",
        )

    return nouvelle_note


@router.put(
    "/{note_id}",
    response_model=NoteResponse,
    summary="Modifier une note",
)
def modifier_note(
    note_id: int,
    donnees: NoteUpdate,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    note = db.get(Note, note_id)

    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note introuvable.",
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
        setattr(note, champ, valeur)

    try:
        db.commit()
        db.refresh(note)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de modifier cette note : conflit de données.",
        )

    return note


@router.delete(
    "/{note_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Supprimer une note",
)
def supprimer_note(
    note_id: int,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    note = db.get(Note, note_id)

    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note introuvable.",
        )

    db.delete(note)
    db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)
