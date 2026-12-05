# ICSPL – Gestion scolaire

**Institut Communautaire Saint Pierre de Limbé**

Application web de gestion scolaire destinée à l'administration d'un établissement d'enseignement secondaire.

Ce projet est réalisé dans le cadre du cours **LOG3550 – Conception et programmation de sites Web II**, à l'ISTEAH, session Automne 2026.

---

## 1. Présentation du projet

ICSPL – Gestion scolaire est une application web qui facilite la gestion administrative et pédagogique d'un établissement scolaire.

Elle permet à l'administrateur de gérer les élèves, les classes, les matières et les notes dans une interface centralisée.

L'application est composée de deux parties principales :

- Un backend REST API développé avec FastAPI.
- Un frontend développé avec Next.js.

Les données sont enregistrées dans une base de données PostgreSQL.

## 2. Fonctionnalités principales

### Authentification
- Connexion de l'administrateur.
- Authentification sécurisée avec JWT.
- Hachage des mots de passe avec bcrypt.
- Protection des opérations nécessitant une authentification.

### Tableau de bord
- Affichage des statistiques générales.
- Accès aux différents modules de gestion.

### Gestion des élèves
- Ajouter un élève.
- Consulter la liste des élèves.
- Rechercher des élèves.
- Modifier les informations d'un élève.
- Supprimer un élève.
- Associer un élève à une classe.
- Générer un matricule.

### Gestion des classes
- Ajouter une classe.
- Consulter les classes.
- Modifier une classe.
- Supprimer une classe.
- Associer une année scolaire à une classe.

### Gestion des matières
- Ajouter une matière.
- Consulter les matières.
- Modifier une matière.
- Supprimer une matière.
- Définir le coefficient de chaque matière.

### Gestion des notes et des résultats
- Enregistrer une note.
- Consulter les notes.
- Modifier une note.
- Supprimer une note.
- Consulter le relevé de notes d'un élève.
- Calculer la moyenne pondérée selon les coefficients des matières.

## 3. Technologies utilisées

| Composant | Technologies |
|---|---|
| Backend | Python, FastAPI |
| Frontend | Next.js 16.5.0, React 19 |
| Langage frontend | TypeScript |
| Interface | Tailwind CSS |
| Base de données | PostgreSQL |
| ORM | SQLAlchemy 2.0 |
| Migrations | Alembic |
| Validation | Pydantic |
| Authentification | JWT |
| Sécurité des mots de passe | bcrypt |
| Communication API | Axios |

## 4. Architecture du dépôt

```text
gestion-scolaire-icspl/
|
|-- backend/
|   |-- app/
|   |   |-- core/
|   |   |   |-- config.py
|   |   |   |-- dependencies.py
|   |   |   '-- security.py
|   |   |
|   |   |-- models/
|   |   |   |-- utilisateur.py
|   |   |   |-- classe.py
|   |   |   |-- eleve.py
|   |   |   |-- matiere.py
|   |   |   '-- note.py
|   |   |
|   |   |-- schemas/
|   |   |-- routers/
|   |   |-- services/
|   |   |-- database.py
|   |   '-- main.py
|   |
|   |-- migrations/
|   |-- scripts/
|   |-- tests/
|   |-- requirements.txt
|   |-- alembic.ini
|   '-- .env.example
|
|-- frontend/
|   |-- src/
|   |   |-- app/
|   |   |   |-- dashboard/
|   |   |   |   |-- eleves/
|   |   |   |   |-- classes/
|   |   |   |   |-- matieres/
|   |   |   |   '-- notes/
|   |   |   |-- layout.tsx
|   |   |   '-- page.tsx
|   |   |
|   |   '-- lib/
|   |       '-- api.ts
|   |
|   |-- package.json
|   '-- .env.example
|
|-- .gitignore
'-- README.md
```

## 5. Prérequis

Avant l'installation, les outils suivants doivent être disponibles :

- Python 3.12 ou une version compatible avec les dépendances du projet.
- Node.js et npm.
- PostgreSQL.
- Git.

Les commandes ci-dessous sont présentées pour macOS et Linux.

## 6. Cloner le dépôt

```bash
git clone https://github.com/agrotheo12-collab/gestion-scolaire-icspl.git

cd gestion-scolaire-icspl
```

## 7. Configuration de la base de données

Créer une base de données PostgreSQL nommée :

```sql
CREATE DATABASE gestion_scolaire_icspl;
```

La configuration d'exemple utilise le port PostgreSQL `5433`. Adapter ce port si votre installation utilise un autre port.

## 8. Installation et configuration du backend

Accéder au dossier backend :

```bash
cd backend
```

Créer un environnement virtuel :

```bash
python3 -m venv .venv
```

Activer l'environnement virtuel :

```bash
source .venv/bin/activate
```

Installer les dépendances :

```bash
pip install -r requirements.txt
```

Créer le fichier de configuration local :

```bash
cp .env.example .env
```

Modifier le fichier `backend/.env` et renseigner les valeurs adaptées à votre environnement :

```env
APP_NAME=ICSPL - Gestion scolaire
DEBUG=true

DATABASE_URL=postgresql+psycopg://postgres:VOTRE_MOT_DE_PASSE@localhost:5433/gestion_scolaire_icspl

SECRET_KEY=REMPLACER_PAR_UNE_CLE_SECRETE_ALEATOIRE
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

ADMIN_EMAIL=admin@icspl.edu.ht
ADMIN_PASSWORD=REMPLACER_PAR_UN_MOT_DE_PASSE_FORT
```

Remplacer les valeurs de démonstration par des informations sécurisées. Ne jamais publier le fichier `.env`.

## 9. Initialisation de la base de données

Depuis le dossier `backend`, avec l'environnement virtuel activé, exécuter :

```bash
alembic upgrade head
```

Cette commande applique les migrations et crée les tables nécessaires.

Créer ensuite le compte administrateur initial :

```bash
python -m scripts.initialiser_admin
```

Les identifiants administrateur sont définis dans le fichier `backend/.env` :

- Adresse électronique : valeur de `ADMIN_EMAIL`.
- Mot de passe : valeur de `ADMIN_PASSWORD`.

## 10. Lancement du backend

Depuis le dossier `backend` :

```bash
uvicorn app.main:app --reload
```

L'API est accessible à l'adresse :

http://127.0.0.1:8000

Documentation interactive de l'API :

http://127.0.0.1:8000/docs

## 11. Installation et configuration du frontend

Ouvrir un deuxième terminal et accéder au dossier frontend :

```bash
cd gestion-scolaire-icspl/frontend
```

Installer les dépendances :

```bash
npm install
```

Créer le fichier de configuration local :

```bash
cp .env.example .env.local
```

La variable suivante doit être configurée :

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

## 12. Lancement du frontend

Depuis le dossier `frontend` :

```bash
npm run dev
```

L'application web est accessible à l'adresse :

http://localhost:3000

L'administrateur peut se connecter avec les identifiants configurés dans `backend/.env`.

## 13. Vérification de la compilation

Pour vérifier la compilation de production du frontend :

```bash
npm run build
```

Pour lancer la version de production après compilation :

```bash
npm run start
```

Pour exécuter les tests du backend :

```bash
cd backend
source .venv/bin/activate
pytest
```

## 14. Sécurité et configuration

Les fichiers suivants contiennent des paramètres locaux et ne doivent pas être publiés :

- `backend/.env`
- `frontend/.env.local`

Les fichiers `.env.example` servent uniquement de modèles de configuration.

Chaque utilisateur doit définir ses propres paramètres, notamment le mot de passe PostgreSQL, la clé secrète JWT et le mot de passe administrateur.

## 15. Dépôt GitHub

Projet :

https://github.com/agrotheo12-collab/gestion-scolaire-icspl

Branche principale : `main`

## 16. Informations académiques

- **Institution :** Institut des Sciences, des Technologies et des Études Avancées d'Haïti (ISTEAH)
- **Cours :** LOG3550 – Conception et programmation de sites Web II
- **Session :** Automne 2026
- **Projet :** Système de gestion scolaire de l'Institut Communautaire Saint Pierre de Limbé (ICSPL)

---
