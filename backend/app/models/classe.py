from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Classe(Base):
    """Modèle représentant une classe scolaire."""

    __tablename__ = "classes"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    nom: Mapped[str] = mapped_column(
        String(100),
        unique=True,
        nullable=False,
        index=True,
    )

    annee_scolaire: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    eleves: Mapped[list["Eleve"]] = relationship(
        back_populates="classe",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<Classe(id={self.id}, nom='{self.nom}')>"
