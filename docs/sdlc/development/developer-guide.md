# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `8c72b92` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
test2 ("simple note pad") is a generated full-stack app with two independent pieces in one repo. The frontend is a Vite + React 19 SPA (TypeScript, Tailwind, TipTap rich text, React Router) whose approved screens (Register, SignIn, Notes) were built against seeded sample data and an OpenAPI-generated client (src/api/client.ts, src/api/schema.ts). The backend is a FastAPI 0.115 service with SQLAlchemy 2.0 models, Alembic migrations, JWT/bearer session auth, and routers for auth, notes and tags; it runs on SQLite by default (DATABASE_URL override for PostgreSQL) and applies Alembic migrations automatically on startup.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for Vite 6 / React 19 / npm scripts)
- Python 3.12
- pip
- PostgreSQL 16 (optional, for the Postgres-backed test suite / docker-compose db service)
- Docker (optional, to run docker-compose.yml and backend/Dockerfile)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. git clone the repository and cd into it
2. Copy .env.example to .env and fill in any required values
3. Backend: cd backend
4. Backend: pip install -r requirements.txt
5. Backend: uvicorn app.main:app --reload (applies Alembic migrations and seeds users on startup; defaults to a local sqlite:///./app.db unless DATABASE_URL is set)
6. Frontend: cd frontend
7. Frontend: npm install
8. Frontend: npm run dev
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev server | `uvicorn app.main:app --reload` | Runs the FastAPI app from backend/, applying Alembic migrations and seeding users on startup |
| frontend dev server | `npm run dev` | Starts the Vite dev server for the React SPA |
| frontend build | `npm run build` | Bundles the app with Vite (no typecheck) |
| frontend preview | `npm run preview` | Serves the production build locally |
| db (compose) | `docker compose up db` | Starts a PostgreSQL 16 container (db service) defined in docker-compose.yml |
| generate API client | `npm run gen:api` | Exports the backend's OpenAPI schema and regenerates frontend/src/api/schema.ts from it |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend` | FastAPI service: app code, Alembic migrations, tests, Dockerfile, requirements |
| `backend/app` | Application package: main.py entrypoint, models, schemas, routers, auth, database, mailer, errors, seed |
| `backend/alembic` | Alembic migration environment and versioned migration scripts |
| `backend/tests` | Pytest unit and integration tests (backend/tests/unit, backend/tests/integration) |
| `backend/scripts` | Utility scripts: export_openapi.py (OpenAPI export), smoke.py |
| `frontend` | Vite + React SPA: source, e2e tests, config |
| `frontend/src` | App source: screens, API client, lib utilities, styles, entrypoints |
| `frontend/e2e` | Playwright end-to-end specs and support helpers |
| `.devcontainer` | Dev container configuration for the project |
| `.quorq` | Quorq platform metadata (handoff/project-start records), not application code |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Backend: one router per architecture component under backend/app/routers/, included in app/main.py
- All Pydantic request/response models inherit ApiModel (backend/app/api_model.py), exposing camelCase JSON while using snake_case in Python
- One schema pair (Create/Read or Request/Response) per entity in backend/app/schemas.py, matching backend/app/models.py SQLAlchemy entities
- IDs are UUID strings generated with uuid4()
- Timestamps are timezone-aware (datetime.now(UTC)) and stored as DateTime(timezone=True)
- Database access is request-scoped via the get_db() dependency; ownership checks always scope queries by the current user's id, returning 404 (not 403) for another user's resource
- Centralized error helpers in backend/app/errors.py (e.g. NOTE_NOT_FOUND, TAG_NOT_FOUND) used across routers
- Database schema managed exclusively through Alembic migrations (backend/alembic/versions/), applied automatically in the app's lifespan startup, never via create_all
- Frontend screens live one-per-module under frontend/src/screens/; shared UI/icon/brand primitives in frontend/src/lib/
- Frontend API calls go only through the generated client (frontend/src/api/client.ts, generated via npm run gen:api), not raw fetch
- Session token stored in localStorage and sent as a bearer token on API calls (frontend/src/lib/api.ts)
- Test files sit beside the code they cover on the frontend (e.g. Notes.tsx / Notes.test.tsx); backend tests are split into tests/unit and tests/integration
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `pytest` | Runs backend unit and integration tests (run from backend/; requires PostgreSQL per TESTING.md), writing a JUnit report to reports/junit/pytest.xml |
| backend lint | `ruff check .` | Lints the backend codebase |
| backend format | `ruff format .` | Formats the backend codebase |
| frontend unit tests | `npm test` | Runs Vitest component tests under src/, with coverage and a JUnit report |
| frontend e2e tests | `npm run test:e2e` | Runs Playwright specs in frontend/e2e/ (boots backend + built frontend locally unless E2E_BASE_URL is set); run npm run test:e2e:install first to fetch Chromium |
| frontend lint | `npm run lint` | Runs ESLint over the frontend app |
| frontend typecheck | `npm run typecheck` | Runs tsc --noEmit (not run by npm run build) |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Backend fails at startup with an alembic.ini missing error | Ensure alembic.ini and the alembic/ directory sit beside backend/app/ (both are copied into the Docker image by backend/Dockerfile); restore them if missing |
| Frontend calls to the API are blocked by CORS in the browser | Set ALLOWED_ORIGINS (comma-separated origins) as an env var for the backend; it defaults to the Vite dev server origins (http://localhost:5173, http://127.0.0.1:5173) |
| `pytest` run from backend/ fails to import app | Run pytest from the backend/ directory itself; pytest.ini sets pythonpath = . so `import app` resolves only when invoked there |
| Playwright e2e tests can't start the backend | Playwright's webServer config expects a backend/.venv with dependencies installed (.venv/bin/python -m uvicorn ...); create that virtualenv and pip install -r backend/requirements.txt into it before running npm run test:e2e |
| Backend tests fail against SQLite | Per TESTING.md the test suite expects PostgreSQL; point DATABASE_URL at a Postgres instance (e.g. the docker-compose.yml db service) before running pytest |
<!-- sdlc:auto:end troubleshooting -->
