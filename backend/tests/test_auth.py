import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import decode_access_token, hash_password
from app.database import Base, get_db
from app.main import app
from app.models import Utilisateur


TEST_EMAIL = "admin@test.icspl"
TEST_PASSWORD = "MotDePasseTest2026!"


@pytest.fixture
def client():
    """Prepare une base SQLite temporaire pour les tests."""

    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    TestingSessionLocal = sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
    )

    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()

    administrateur = Utilisateur(
        email=TEST_EMAIL,
        mot_de_passe_hache=hash_password(TEST_PASSWORD),
    )

    db.add(administrateur)
    db.commit()
    db.close()

    def override_get_db():
        session = TestingSessionLocal()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def test_login_reussi(client):
    """Verifye koneksyon ak bon idantifyan."""

    response = client.post(
        "/auth/login",
        json={
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["token_type"] == "bearer"
    assert "access_token" in data

    payload = decode_access_token(data["access_token"])

    assert payload["sub"] == TEST_EMAIL


def test_login_mauvais_mot_de_passe(client):
    """Verifye rejè yon move modpas."""

    response = client.post(
        "/auth/login",
        json={
            "email": TEST_EMAIL,
            "password": "MauvaisMotDePasse123!",
        },
    )

    assert response.status_code == 401


def test_login_utilisateur_inexistant(client):
    """Verifye rejè yon imèl ki pa egziste."""

    response = client.post(
        "/auth/login",
        json={
            "email": "inconnu@test.icspl",
            "password": TEST_PASSWORD,
        },
    )

    assert response.status_code == 401


def test_login_donnees_invalides(client):
    """Verifye validasyon done koneksyon yo."""

    response = client.post(
        "/auth/login",
        json={
            "email": "adresse-invalide",
            "password": TEST_PASSWORD,
        },
    )

    assert response.status_code == 422
