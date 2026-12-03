from datetime import date

from sqlalchemy import Date, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Eleve(Base):
    """Modèle représentant un élève de l'établissement."""

    __tablename__ = "eleves"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    matricule: Mapped[str] = mapped_column(
        String(30),
        unique=True,
        nullable=False,
        index=True,
    )

    nom: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    prenom: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    date_naissance: Mapped[date] = mapped_column(
        Date,
        nullable=False,
    )

    sexe: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    classe_id: Mapped[int] = mapped_column(
        ForeignKey("classes.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    classe: Mapped["Classe"] = relationship(
        back_populates="eleves",
    )

    notes: Mapped[list["Note"]] = relationship(
        back_populates="eleve",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return (
            f"<Eleve(id={self.id}, "
            f"matricule='{self.matricule}', "
            f"nom='{self.nom}')>"
        )