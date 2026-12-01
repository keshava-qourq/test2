# Traceability Matrix

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start legend -->
Built from recorded links, not written by a model: requirement key → plan item (`source_stable_key`) → development ticket (`stable_key`) → the ticket's test steps → the last live deployment that started after the work finished. **AC tests** counts the story's acceptance criteria that have a test case, and those whose test cases all passed in the latest finished E2E run. **Tests** counts the tests written for the story, and **Result** how many last passed, how many failed and when, as of this page's generation; the Documentation tab shows them live.
<!-- sdlc:auto:end legend -->

<!-- sdlc:auto:start matrix -->
| Requirement | Epic | Title | Plan items | Sprint | Design | Code | Commits | Ticket | Test step | Tests | Result | AC tests | Deployed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| US-001 | EPIC-001 | Register with email and password | US-001 | 1 | POST /auth/register, api, db, spa, users | backend/app/errors.py, backend/app/mailer.py, backend/app/main.py, backend/app/routers/auth.py, backend/app/schemas.py +14 more | 231a9f2 | delivered | succeeded | 0 | No tests | 0/4 tested · 0/4 passing | — |
| US-002 | EPIC-001 | Sign in to an existing account | US-002 | 1 | POST /auth/login, api, db, sessions, spa, users | backend/app/auth.py, backend/app/errors.py, backend/tests/integration/test_auth.py, backend/tests/unit/test_auth.py, frontend/src/api/openapi.json +3 more | 591b014 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-003 | EPIC-001 | Sign out and session expiry | US-003 | 1 | POST /auth/logout, api, db, sessions, spa | backend/alembic/versions/0002_session_expiry.py, backend/app/auth.py, backend/app/models.py, backend/app/routers/auth.py, backend/tests/integration/test_auth.py +6 more | 0f83a1a | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-004 | EPIC-002 | See only my own notes | US-004 | 2 | GET /notes, GET /notes/{id}, api, db, notes | backend/app/errors.py, backend/app/routers/notes.py, backend/app/schemas.py, backend/tests/integration/test_notes.py, backend/tests/unit/test_notes.py +2 more | 813f051 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-005 | EPIC-002 | Access my notes across devices | US-005 | 2 | GET /notes, GET /notes/{id}, api, db, notes, spa | backend/tests/integration/test_us005_access_across_devices.py, backend/tests/unit/test_notes.py, frontend/src/screens/Notes.test.tsx, frontend/src/screens/Notes.tsx | 992c3e4 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-006 | EPIC-003 | Create a note | US-006 | 1 | POST /notes, api, db, notes, spa | backend/alembic/versions/0003_notes.py, backend/app/main.py, backend/app/models.py, backend/app/routers/notes.py, backend/app/schemas.py +6 more | c214de5 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-007 | EPIC-003 | Edit a note | US-007 | 2 | PATCH /notes/{id}, api, db, notes, spa | backend/app/routers/notes.py, backend/app/schemas.py, backend/tests/integration/test_notes.py, backend/tests/unit/test_notes.py, frontend/src/api/openapi.json +5 more | 920d051 | delivered | succeeded | 0 | No tests | 0/1 tested · 0/1 passing | — |
| US-008 | EPIC-003 | Auto-save while typing | US-008 | 3 | PATCH /notes/{id}, api, notes, spa | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-009 | EPIC-003 | Delete a note | US-009 | 2 | DELETE /notes/{id}, api, db, notes, spa | backend/app/routers/notes.py, backend/tests/integration/test_notes.py, backend/tests/unit/test_notes.py, frontend/src/api/openapi.json, frontend/src/api/schema.ts +2 more | 433a2ba | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-010 | EPIC-003 | View the notes list | US-010 | 2 | GET /notes, api, notes, spa | backend/tests/integration/test_notes.py, backend/tests/unit/test_notes.py, frontend/src/screens/Notes.test.tsx | 13e16b1 | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-011 | EPIC-004 | Format note content with rich text | US-011, US-011-T1, US-011-T2, US-011-T3, US-011-T4 | 3 | GET /notes/{id}, PATCH /notes/{id}, api, notes, spa | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-012 | EPIC-005 | Search notes by keyword | US-012 | 3 | GET /notes, api, db, notes, spa | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-013 | EPIC-005 | Create and apply tags | US-013 | 4 | DELETE /notes/{id}/tags/{tag_id}, GET /tags, POST /notes/{id}/tags, api, db, note_tags, spa, tags | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-014 | EPIC-005 | Filter notes by tag | US-014 | 4 | GET /notes, GET /tags, api, note_tags, notes, spa, tags | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-015 | EPIC-006 | Use the app on desktop and mobile browsers | US-015 | 4 | spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-016 | EPIC-006 | Use the app free of charge | US-016 | 1 | spa | backend/tests/integration/test_us016_free_of_charge.py, frontend/src/screens/Notes.test.tsx, frontend/src/screens/Register.test.tsx | ca43b02 | delivered | succeeded | 0 | No tests | 0/1 tested · 0/1 passing | — |
<!-- sdlc:auto:end matrix -->
