# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `48f3fea` · model `claude-sonnet-5`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
test2 ("simple note pad") is a generated two-part application: a FastAPI backend and a Vite + React 19 single-page frontend, built per the Quorq AI SDLC platform's conventions. The backend exposes a small REST API (health check, registration/login/logout, and note creation) backed by SQLAlchemy models and Alembic migrations, defaulting to a local SQLite file but designed to run against PostgreSQL in deployment and tests. The frontend is a set of approved, already-designed screens (Register, SignIn, Notes) that currently run on seeded sample data and call the backend through a generated OpenAPI client.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Node.js (for the Vite/React frontend, React 19 + Vite 6)
- npm (used for all frontend scripts)
- Python 3.12 (matches backend/Dockerfile)
- pip
- Docker and Docker Compose (optional, to run the PostgreSQL 16 service in docker-compose.yml)
- PostgreSQL 16 (required for the backend's pytest suite; not required for `uvicorn --reload` which defaults to SQLite)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. Clone the repository and open a terminal at its root.
2. Copy .env.example to .env and fill in any required values for your environment.
3. Backend: cd backend && pip install -r requirements.txt
4. (Optional, for backend tests) Start PostgreSQL: docker compose up -d db
5. Frontend: cd frontend && npm install
6. Start the backend: cd backend && uvicorn app.main:app --reload
7. Start the frontend in another terminal: cd frontend && npm run dev
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev server | `uvicorn app.main:app --reload` | Runs the FastAPI app from backend/, applying Alembic migrations and seeding users on startup (app/main.py). |
| frontend dev server | `npm run dev` | Starts the Vite dev server for the React SPA (run from frontend/). |
| frontend build | `npm run build` | Bundles the frontend with Vite; does not typecheck. |
| frontend preview | `npm run preview` | Serves the production build locally. |
| generate API client | `npm run gen:api` | Exports the backend's OpenAPI schema and regenerates frontend/src/api/schema.ts from it. |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `.devcontainer` | VS Code devcontainer configuration for a consistent development environment. |
| `.quorq` | Platform metadata (handoff and project-start records) used by the Quorq AI SDLC platform, not application code. |
| `backend` | FastAPI service: app code, migrations, tests, and scripts. |
| `backend/app` | Application code: entrypoint (main.py), database/session setup, models, Pydantic schemas, auth, mailer, errors, and routers. |
| `backend/alembic` | Alembic migration environment and versioned migration scripts that define the database schema. |
| `backend/tests` | Pytest unit and integration tests for the backend, including auth and notes endpoints. |
| `backend/scripts` | Utility scripts: exporting the OpenAPI spec and a smoke-test script. |
| `frontend` | Vite + React SPA: approved screens, API client, styling, and end-to-end tests. |
| `frontend/src` | Application source: screens (Register, SignIn, Notes), navigation shell (App.tsx), API client/lib code, and styling. |
| `frontend/e2e` | Playwright end-to-end specs and supporting fixtures, run against either a locally built app or a deployed URL. |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- Backend request/response models inherit from a shared ApiModel base so their JSON uses camelCase field names (app/api_model.py, app/schemas.py).
- One FastAPI router per architecture component that owns endpoints, mounted in app/main.py (app/routers/).
- Unimplemented generated routes return a typed StubResponse rather than raising, keeping the service startable with a complete OpenAPI document.
- Database schema is managed exclusively through Alembic migrations (backend/alembic/versions), never via SQLAlchemy create_all; migrations run automatically at app startup (app/main.py).
- One SQLAlchemy model class per entity in app/models.py, with UUID-style string primary keys.
- Frontend screens are one module per approved screen under src/screens/, routed from a single table in src/App.tsx.
- Frontend calls the backend only through the generated client in src/api/client.ts, produced from the backend's OpenAPI schema via `npm run gen:api`.
- Session bearer token is stored in localStorage (src/lib/api.ts) and attached to authenticated requests; routes behind sign-in are gated via a RequireSession wrapper in App.tsx.
- Shared UI building blocks and icon vocabulary live in src/lib/ui.tsx and src/lib/icons.tsx; brand tokens/CSS variables live in src/lib/brand.ts and src/index.css.
- Frontend component tests sit beside the component they cover (e.g. src/screens/Notes.test.tsx); Playwright end-to-end specs are separated under e2e/.
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `pytest` | Runs backend unit and integration tests (requires PostgreSQL for full coverage per TESTING.md); writes JUnit XML to reports/junit/pytest.xml. |
| backend lint | `ruff check .` | Lints the backend codebase. |
| backend format | `ruff format .` | Formats the backend codebase. |
| frontend unit tests | `npm run test` | Runs Vitest component tests under src/, writing JUnit XML to reports/junit/vitest.xml and coverage to coverage/. |
| frontend lint | `npm run lint` | Runs ESLint over the frontend app; this is the gate the platform checks during development. |
| frontend typecheck | `npm run typecheck` | Runs `tsc --noEmit` (not enforced by the build, but worth keeping green). |
| frontend e2e install | `npm run test:e2e:install` | Installs the Chromium browser needed by Playwright. |
| frontend e2e tests | `npm run test:e2e` | Runs Playwright acceptance tests from e2e/; without E2E_BASE_URL it boots the backend (SQLite) and builds/serves the frontend itself. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| Running `pytest` from the repository root fails to import `app`. | Run pytest from the backend/ directory; pytest.ini sets pythonpath = . relative to that location. |
| Backend startup fails with an error about alembic.ini being missing. | Ensure alembic.ini and the alembic/ directory sit beside backend/app/ (they are copied into the Docker image and are required for prepare_database() to run migrations). |
| Frontend dev server calls to the API fail with a CORS error. | Confirm the backend's ALLOWED_ORIGINS includes the frontend's origin, or rely on the default dev origins (http://localhost:5173) already allowed in app/main.py. |
| Playwright e2e tests fail or hang waiting on the backend. | Make sure backend/.venv exists with dependencies installed (playwright.config.ts invokes .venv/bin/python directly), or set E2E_BASE_URL to point at an already-running deployment. |
| Backend pytest suite fails or behaves unexpectedly against the default SQLite database. | Point DATABASE_URL at a PostgreSQL instance (e.g. via `docker compose up -d db`) as described in TESTING.md; some tests expect PostgreSQL. |
<!-- sdlc:auto:end troubleshooting -->
