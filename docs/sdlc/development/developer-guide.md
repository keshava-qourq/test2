# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `95c8fea` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
test2 ("simple note pad") is a generated full-stack app: a FastAPI backend (Python 3.12, SQLAlchemy, Alembic migrations, JWT-based sessions) backed by PostgreSQL in production and SQLite by default locally, and a Vite + React 19 single-page frontend (TypeScript, Tailwind, React Router) that currently ships with full UI screens but talks to the backend through a generated OpenAPI client. The backend exposes auth (register/login/logout/me) and CRUD-ish notes endpoints, each note scoped to its owning user.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Python 3.12 (backend Dockerfile base image)
- pip
- Node.js (for npm, Vite 6, React 19 tooling)
- npm
- Docker / Docker Compose (to run the PostgreSQL 16 service in docker-compose.yml)
- PostgreSQL 16 (required to run backend's pytest suite per TESTING.md; SQLite is used by default for `uvicorn`/dev)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository
2. Backend: cd backend
3. Backend: pip install -r requirements.txt
4. Backend: uvicorn app.main:app --reload (runs Alembic migrations and seeds users on startup, app/main.py)
5. Frontend (new shell): cd frontend
6. Frontend: npm install
7. Frontend: npm run dev
8. Optional: docker compose up -d db (from repo root) to start a local PostgreSQL 16 instance for the backend test suite, per TESTING.md
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev server | `uvicorn app.main:app --reload` | Runs the FastAPI app from backend/, applying Alembic migrations and seeding users on startup |
| frontend dev server | `npm run dev` | Starts the Vite dev server for the React SPA |
| frontend build | `npm run build` | Bundles the app with Vite (does not typecheck) |
| frontend preview | `npm run preview` | Serves the built frontend bundle locally |
| generate API client | `npm run gen:api` | Exports the backend's OpenAPI spec and regenerates frontend/src/api/schema.ts via openapi-typescript |
| db (compose) | `docker compose up -d db` | Starts the PostgreSQL 16 service defined in docker-compose.yml |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `backend` | FastAPI service: app code, Alembic migrations, scripts, and tests |
| `backend/app` | Application package: main.py entrypoint, models, schemas, routers, auth, database, mailer |
| `backend/app/routers` | One router per API component (auth registration/logout, notes) |
| `backend/alembic` | Alembic migration environment and versioned migration scripts |
| `backend/tests` | Unit and integration tests (pytest), split into tests/unit and tests/integration |
| `backend/scripts` | Utility scripts: export_openapi.py (spec export), smoke.py |
| `frontend` | Vite + React SPA: source, API client, e2e tests, build config |
| `frontend/src` | Application source: screens, lib helpers, generated API client, entrypoint |
| `frontend/src/screens` | One module per approved screen (Register, SignIn, Notes) plus their tests |
| `frontend/src/lib` | Shared helpers: API session handling (api.ts), UI/icon vocabulary, brand tokens, rich text, navigation |
| `frontend/src/api` | Generated OpenAPI client, schema types, and the committed openapi.json spec |
| `frontend/e2e` | Playwright acceptance tests and supporting fixtures |
| `.devcontainer` | Devcontainer configuration for a consistent development environment |
| `.quorq` | Platform metadata (handoff/project-start) used by the Quorq AI SDLC platform, not application code |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Every Pydantic schema extends ApiModel (app/api_model.py) so JSON fields are camelCase on the wire while Python stays snake_case
- One FastAPI router per architecture component (auth, notes), each declaring its own endpoints
- Each route handler takes the DB session and current user/session via FastAPI Depends (get_db, current_user, current_session)
- Notes queries always filter by Note.user_id == current user's id; a note owned by someone else returns 404 (NOTE_NOT_FOUND), never a 403, to avoid confirming existence
- Schema changes go through Alembic migrations in backend/alembic/versions, never SQLAlchemy create_all
- Backend tests split into tests/unit and tests/integration, with integration tests named after user stories (e.g. test_us001_registration.py)
- Frontend screens live one-per-file under src/screens/, built against the shared component/icon vocabulary in src/lib/ui.tsx and src/lib/icons.tsx and the brand tokens in src/lib/brand.ts / index.css
- Frontend component tests sit beside the component they cover (e.g. Notes.test.tsx next to Notes.tsx); Playwright e2e specs live under frontend/e2e
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `pytest` | Runs backend unit and integration tests (requires PostgreSQL; see TESTING.md); writes JUnit XML to reports/junit/pytest.xml |
| backend lint | `ruff check .` | Lints the backend Python code |
| backend format | `ruff format .` | Formats the backend Python code |
| frontend unit tests | `npm run test` | Runs Vitest component tests under src/ |
| frontend e2e tests | `npm run test:e2e` | Runs Playwright acceptance tests from frontend/e2e (builds/serves the app, or targets E2E_BASE_URL if set) |
| install e2e browser | `npm run test:e2e:install` | Installs the Chromium browser Playwright needs |
| frontend lint | `npm run lint` | Runs ESLint over the frontend app |
| frontend typecheck | `npm run typecheck` | Runs tsc --noEmit to typecheck the frontend |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| `pytest` fails to connect to a database | Backend tests require PostgreSQL (see TESTING.md); start it with `docker compose up -d db` from the repo root before running pytest |
| Frontend calls to the API are blocked by CORS | Set ALLOWED_ORIGINS (comma-separated) to match the frontend's origin when running the backend outside of the default dev ports (localhost:5173 / 127.0.0.1:5173) |
| `uvicorn app.main:app` fails on startup referencing Alembic | Ensure alembic.ini and the alembic/ directory sit beside backend/app (the Dockerfile copies both); the app runs `alembic upgrade head` on startup and raises if alembic.ini is missing |
| Frontend build succeeds but `tsc` fails | `npm run build` does not typecheck; run `npm run typecheck` separately to catch type errors before deploying |
| Playwright e2e tests don't start the backend | The Playwright config boots the backend itself via its own virtualenv at backend/.venv/bin/python; ensure backend dependencies are installed there, or set E2E_BASE_URL to point at an already-running/deployed app |
<!-- sdlc:auto:end troubleshooting -->
