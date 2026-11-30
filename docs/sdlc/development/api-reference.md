# API Reference

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start endpoints -->
| Method | Path | Handler | Source | Summary |
|---|---|---|---|---|
| POST | /auth/login | login | `backend/app/auth.py:176` | — |
| POST | /auth/logout | logout | `backend/app/routers/auth.py:69` | — |
| GET | /auth/me | me | `backend/app/auth.py:192` | — |
| POST | /auth/register | register | `backend/app/routers/auth.py:29` | — |
| GET | /health | health | `backend/app/main.py:91` | Liveness probe, and the only route here that is not a stub. |
| POST | /notes | create_note | `backend/app/routers/notes.py:25` | — |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
**Designed but missing:**

- DELETE /notes/{id}
- DELETE /notes/{id}/tags/{tag_id}
- GET /notes
- GET /notes/{id}
- GET /tags
- PATCH /notes/{id}
- POST /auth/password-reset/confirm
- POST /auth/password-reset/request
- POST /notes/{id}/tags

**Code only:**

- GET /auth/me
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `48f3fea`
<!-- sdlc:auto:end source -->
