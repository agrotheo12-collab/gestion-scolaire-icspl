from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.dependencies import CurrentUser
from app.database import get_db
from app.models import Classe, Eleve, Matiere, Note


router = APIRouter(
    prefix="/stats",
    tags=["Statistiques"],
)


@router.get(
    "",
    summary="Obtenir les statistiques générales",
)
def obtenir_statistiques(
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    """Retourne les nombres d'élèves, de classes, de matières et de notes."""

    total_eleves = db.scalar(
        select(func.count(Eleve.id))
    ) or 0

    total_classes = db.scalar(
        select(func.count(Classe.id))
    ) or 0

    total_matieres = db.scalar(
        select(func.count(Matiere.id))
    ) or 0

    total_notes = db.scalar(
        select(func.count(Note.id))
    ) or 0

    return {
        "total_eleves": total_eleves,
        "total_classes": total_classes,
        "total_matieres": total_matieres,
        "total_notes": total_notes,
    }
