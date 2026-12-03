from datetime import date
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    Date,
    ForeignKey,
    Numeric,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Note(Base):
    """Modèle représentant la note d'un élève dans une matière."""

    __tablename__ = "notes"

    __table_args__ = (
        CheckConstraint(
            "valeur >= 0 AND valeur <= 100",
            name="ck_notes_valeur_entre_0_et_100",
        ),
        UniqueConstraint(
            "eleve_id",
            "matiere_id",
            name="uq_notes_eleve_matiere",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    eleve_id: Mapped[int] = mapped_column(
        ForeignKey("eleves.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    matiere_id: Mapped[int] = mapped_column(
        ForeignKey("matieres.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    valeur: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        nullable=False,
    )

    date: Mapped[date] = mapped_column(
        Date,
        default=date.today,
        nullable=False,
    )

    eleve: Mapped["Eleve"] = relationship(
        back_populates="notes",
    )

    matiere: Mapped["Matiere"] = relationship(
        back_populates="notes",
    )

    def __repr__(self) -> str:
        return (
            f"<Note(id={self.id}, eleve_id={self.eleve_id}, "
            f"matiere_id={self.matiere_id}, valeur={self.valeur})>"
        )
