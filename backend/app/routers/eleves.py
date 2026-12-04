from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.dependencies import CurrentUser
from app.database import get_db
from app.models import Classe, Eleve, Matiere, Note
from app.schemas.eleve import EleveCreate, EleveResponse, EleveUpdate, LigneReleve, ReleveResponse


router = APIRouter(
    prefix="/eleves",
    tags=["Élèves"],
)


@router.get(
    "",
    response_model=list[EleveResponse],
    summary="Lister les élèves",
)
def lister_eleves(
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
    classe_id: int | None = Query(default=None, gt=0),
    recherche: str | None = Query(default=None, min_length=1),
):
    requete = select(Eleve).order_by(Eleve.nom, Eleve.prenom)

    if classe_id is not None:
        requete = requete.where(Eleve.classe_id == classe_id)

    if recherche:
        terme = f"%{recherche.strip()}%"
        requete = requete.where(
            or_(
                Eleve.nom.ilike(terme),
                Eleve.prenom.ilike(terme),
                Eleve.matricule.ilike(terme),
            )
        )

    return db.scalars(requete).all()


@router.post(
    "",
    response_model=EleveResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Créer un élève",
)
def creer_eleve(
    donnees: EleveCreate,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    classe = db.get(Classe, donnees.classe_id)

    if classe is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Classe introuvable.",
        )

    nouvel_eleve = Eleve(
        matricule="TEMPORAIRE",
        **donnees.model_dump(),
    )
    db.add(nouvel_eleve)

    try:
        db.flush()
        nouvel_eleve.matricule = (
            f"{nouvel_eleve.nom[:3].upper()}"
            f"{nouvel_eleve.date_naissance.year % 100:02d}"
            f"{nouvel_eleve.id:04d}"
        )
        db.commit()
        db.refresh(nouvel_eleve)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de créer cet élève : conflit de données.",
        )

    return nouvel_eleve


@router.get(
    "/{eleve_id}",
    response_model=EleveResponse,
    summary="Consulter un élève",
)
def obtenir_eleve(
    eleve_id: int,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    eleve = db.get(Eleve, eleve_id)

    if eleve is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Élève introuvable.",
        )

    return eleve


@router.put(
    "/{eleve_id}",
    response_model=EleveResponse,
    summary="Modifier un élève",
)
def modifier_eleve(
    eleve_id: int,
    donnees: EleveUpdate,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    eleve = db.get(Eleve, eleve_id)

    if eleve is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Élève introuvable.",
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

    if "classe_id" in modifications:
        classe = db.get(Classe, modifications["classe_id"])
        if classe is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Classe introuvable.",
            )

    for champ, valeur in modifications.items():
        setattr(eleve, champ, valeur)

    try:
        db.commit()
        db.refresh(eleve)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de modifier cet élève : conflit de données.",
        )

    return eleve


@router.delete(
    "/{eleve_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Supprimer un élève",
)
def supprimer_eleve(
    eleve_id: int,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    eleve = db.get(Eleve, eleve_id)

    if eleve is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Élève introuvable.",
        )

    db.delete(eleve)
    db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get(
    "/{eleve_id}/releve",
    response_model=ReleveResponse,
    summary="Consulter le relevé de notes d'un élève",
)
def obtenir_releve(
    eleve_id: int,
    utilisateur: CurrentUser,
    db: Annotated[Session, Depends(get_db)],
):
    eleve = db.get(Eleve, eleve_id)

    if eleve is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Élève introuvable.",
        )

    resultats = db.execute(
        select(Note, Matiere)
        .join(Matiere, Note.matiere_id == Matiere.id)
        .where(Note.eleve_id == eleve_id)
        .order_by(Matiere.nom)
    ).all()

    lignes = []
    total_coefficients = Decimal("0.00")
    somme_ponderee = Decimal("0.00")

    for note, matiere in resultats:
        coefficient = Decimal(matiere.coefficient)
        valeur = Decimal(note.valeur)

        total_coefficients += coefficient
        somme_ponderee += valeur * coefficient

        lignes.append(
            LigneReleve(
                matiere_id=matiere.id,
                matiere=matiere.nom,
                coefficient=coefficient,
                note=valeur,
            )
        )

    if total_coefficients > 0:
        moyenne = (
            somme_ponderee / total_coefficients
        ).quantize(
            Decimal("0.01"),
            rounding=ROUND_HALF_UP,
        )
    else:
        moyenne = Decimal("0.00")

    return ReleveResponse(
        eleve=eleve,
        notes=lignes,
        total_coefficients=total_coefficients,
        moyenne_ponderee=moyenne,
    )
