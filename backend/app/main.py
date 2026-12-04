from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers.auth import router as auth_router
from app.routers.stats import router as stats_router
from app.routers.classes import router as classes_router
from app.routers.eleves import router as eleves_router
from app.routers.matieres import router as matieres_router
from app.routers.notes import router as notes_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Jere demaraj ak fèmti aplikasyon an."""
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="API de gestion scolaire de l'Institut Communautaire Saint Pierre de Limbé.",
    version="1.0.0",
    lifespan=lifespan,
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth_router)
app.include_router(stats_router)
app.include_router(classes_router)
app.include_router(eleves_router)
app.include_router(matieres_router)
app.include_router(notes_router)


@app.get(
    "/",
    tags=["Accueil"],
    summary="Vérifier le fonctionnement de l'API",
)
def accueil():
    return {
        "message": "Bienvenue sur l'API de gestion scolaire ICSPL.",
        "documentation": "/docs",
        "version": "1.0.0",
    }


@app.get(
    "/sante",
    tags=["Santé"],
    summary="Vérifier l'état de l'API",
)
def verifier_sante():
    return {"statut": "opérationnel"}
