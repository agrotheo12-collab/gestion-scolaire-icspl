from sqlalchemy import select

from app.core.config import settings
from app.core.security import hash_password
from app.database import SessionLocal
from app.models.utilisateur import Utilisateur


def initialiser_admin() -> None:
    """Kreye kont administratè inisyal la yon sèl fwa."""

    db = SessionLocal()

    try:
        utilisateurs = db.scalars(
            select(Utilisateur)
        ).all()

        admin_existant = next(
            (
                utilisateur
                for utilisateur in utilisateurs
                if utilisateur.email == settings.ADMIN_EMAIL
            ),
            None,
        )

        if admin_existant is not None:
            print("Le compte administrateur existe déjà.")
            return

        if utilisateurs:
            print(
                "Initialisation annulée : "
                "un autre utilisateur existe déjà."
            )
            return

        nouvel_admin = Utilisateur(
            email=settings.ADMIN_EMAIL,
            mot_de_passe_hache=hash_password(
                settings.ADMIN_PASSWORD
            ),
        )

        db.add(nouvel_admin)
        db.commit()

        print("Compte administrateur créé avec succès.")
        print("Adresse administrateur :", settings.ADMIN_EMAIL)
        print("Mot de passe : stocké sous forme de hash bcrypt.")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    initialiser_admin()
