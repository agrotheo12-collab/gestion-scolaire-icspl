from decimal import Decimal

from sqlalchemy import CheckConstraint, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Matiere(Base):
    """Modèle représentant une matière scolaire."""

    __tablename__ = "matieres"

    __table_args__ = (
        CheckConstraint(
            "coefficient > 0",
            name="ck_matieres_coefficient_positif",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    nom: Mapped[str] = mapped_column(
        String(150),
        unique=True,
        nullable=False,
        index=True,
    )

    coefficient: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        nullable=False,
    )

    notes: Mapped[list["Note"]] = relationship(
        back_populates="matiere",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<Matiere(id={self.id}, nom='{self.nom}')>"
