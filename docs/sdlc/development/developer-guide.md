# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `9851fdc` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
test2 is a generated "simple note pad" app built as two separate applications in one repo. The frontend is a Vite + React 19 SPA (TypeScript, Tailwind, React Router) whose screens were generated from an approved design and currently run on seeded sample data; wiring them to the real backend is not yet done. The backend is a FastAPI 0.115 service with SQLAlchemy 2.0 models, Alembic migrations, and JWT-based session auth, exposing auth and notes endpoints; it runs against SQLite by default and PostgreSQL 16 in Docker/tests/production. An OpenAPI-generated TypeScript client (openapi-fetch) bridges the two.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for npm and Vite 6 / React 19 toolchain)
- Python 3.12 (matches backend/Dockerfile)
- pip
- Docker and Docker Compose (for the PostgreSQL 16 service in docker-compose.yml)
- PostgreSQL 16 (via docker-compose, required for backend tests per TESTING.md)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository.
2. Copy .env.example to .env and set the required values for your environment.
3. Start the database: `docker compose up -d db` (PostgreSQL 16, defined in docker-compose.yml).
4. Backend: `cd backend && pip install -r requirements.txt`.
5. Backend: ensure DATABASE_URL (if set) points at the running Postgres instance, or leave unset to use the local SQLite default (app/database.py).
6. Run the backend once to apply migrations and seed data automatically on startup: `uvicorn app.main:app --reload`.
7. Frontend: `cd frontend && npm install`.
8. Frontend: `npm run dev` to start the Vite dev server against the backend.
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev | `cd backend && uvicorn app.main:app --reload` | Runs the FastAPI app; on startup it runs Alembic migrations (app/main.py prepare_database) and seeds initial users (app/seed.py). |
| frontend dev | `cd frontend && npm run dev` | Starts the Vite dev server for the React SPA. |
| frontend build | `cd frontend && npm run build` | Bundles the app with Vite; does not typecheck. |
| frontend preview | `cd frontend && npm run preview` | Serves the production build locally. |
| db up | `docker compose up -d db` | Starts the PostgreSQL 16 container defined in docker-compose.yml. |
| generate API client | `cd frontend && npm run gen:api` | Exports the backend's OpenAPI spec and regenerates src/api/schema.ts via openapi-typescript. |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend` | FastAPI service: app code, Alembic migrations, tests, and the Dockerfile. |
| `backend/app` | Application package: entrypoint (main.py), models, schemas, routers, auth, database, mailer, seed logic. |
| `backend/alembic` | Alembic migration environment and versioned migration scripts. |
| `backend/tests` | Unit and integration tests (pytest), split into unit/ and integration/. |
| `backend/scripts` | Utility scripts: exporting the OpenAPI spec and a smoke test. |
| `frontend` | Vite + React SPA: approved screens, generated API client, config and tests. |
| `frontend/src` | App source: screens, shared lib (api/ui/icons/brand), entrypoints, generated API client. |
| `frontend/e2e` | Playwright end-to-end specs and support helpers. |
| `.devcontainer` | Devcontainer configuration for a consistent development environment. |
| `.quorq` | Platform metadata for the Quorq AI SDLC tooling (handoff/project-start records). |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- One FastAPI router per architecture component owning endpoints (app/routers/auth.py, app/routers/notes.py), included in app/main.py.
- All request/response models extend ApiModel (app/api_model.py), serializing fields as camelCase over the wire while Python code stays snake_case.
- Unimplemented routes return a typed StubResponse rather than raising, keeping the service and its OpenAPI doc complete before handlers are built.
- Database schema changes go through Alembic migrations in backend/alembic/versions/, never SQLAlchemy create_all; the app applies migrations on startup.
- Notes/user-scoped endpoints return 404 (NOTE_NOT_FOUND) for records owned by another user, identical to a missing record, to avoid confirming existence.
- Frontend screens live one module per screen under src/screens/; shared UI/icon/brand vocabulary lives in src/lib/.
- Frontend API calls go only through the generated client in src/api/client.ts (from npm run gen:api), never raw fetch.
- Linting/formatting enforced via ruff (backend) and ESLint/Prettier (frontend); ruff.toml and eslint.config.js define the rules.
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `cd backend && pytest` | Runs unit and integration tests; requires PostgreSQL (see TESTING.md). Writes a JUnit report to reports/junit/pytest.xml. |
| backend lint | `cd backend && ruff check .` | Lints the backend Python code. |
| backend format | `cd backend && ruff format .` | Formats the backend Python code. |
| frontend unit tests | `cd frontend && npm test` | Runs Vitest component tests located beside the components they cover. |
| frontend lint | `cd frontend && npm run lint` | Runs ESLint over the whole frontend app; this gate must stay green. |
| frontend typecheck | `cd frontend && npm run typecheck` | Runs tsc --noEmit; not run by the build step but worth keeping clean. |
| frontend e2e | `cd frontend && npm run test:e2e` | Runs Playwright acceptance tests from e2e/; boots the backend and a production preview build locally unless E2E_BASE_URL is set. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Frontend calls to the backend fail with a CORS error. | Set ALLOWED_ORIGINS (comma-separated) to the frontend's origin; the backend defaults to allowing only http://localhost:5173 and http://127.0.0.1:5173 in development (app/main.py). |
| `pytest` fails with import errors for `app`. | Run pytest from the backend/ directory so pytest.ini's pythonpath setting applies, or ensure you invoke it as `cd backend && pytest`. |
| Backend tests fail or are skipped due to database errors. | The test suite requires PostgreSQL rather than the default SQLite; start it with `docker compose up -d db` and point DATABASE_URL at it, per TESTING.md. |
| `npm run test:e2e` fails to reach the backend. | Playwright expects backend dependencies installed in backend/.venv and will boot it on 127.0.0.1:8000 itself unless E2E_BASE_URL is set to a already-deployed app. |
| Backend container/app fails to start with an alembic.ini error. | Ensure alembic.ini and the alembic/ directory are present beside backend/app (the Dockerfile copies both); prepare_database() in app/main.py requires them to run migrations. |
<!-- sdlc:auto:end troubleshooting -->
