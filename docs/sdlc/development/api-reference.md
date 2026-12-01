# API Reference

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start endpoints -->
| Method | Path | Handler | Source | Summary |
|---|---|---|---|---|
| POST | /auth/login | login | `backend/app/auth.py:176` | — |
| POST | /auth/logout | logout | `backend/app/routers/auth.py:69` | — |
| GET | /auth/me | me | `backend/app/auth.py:192` | — |
| POST | /auth/register | register | `backend/app/routers/auth.py:29` | — |
| GET | /health | health | `backend/app/main.py:92` | Liveness probe, and the only route here that is not a stub. |
| GET | /notes | list_notes | `backend/app/routers/notes.py:61` | — |
| POST | /notes | create_note | `backend/app/routers/notes.py:32` | — |
| DELETE | /notes/{id} | delete_note | `backend/app/routers/notes.py:117` | — |
| GET | /notes/{id} | get_note | `backend/app/routers/notes.py:93` | — |
| PATCH | /notes/{id} | update_note | `backend/app/routers/notes.py:137` | — |
| POST | /notes/{id}/tags | create_note_tag | `backend/app/routers/tags.py:47` | — |
| DELETE | /notes/{id}/tags/{tag_id} | delete_note_tag | `backend/app/routers/tags.py:80` | — |
| GET | /tags | list_tags | `backend/app/routers/tags.py:34` | — |
<!-- sdlc:auto:end endpoints -->

<!-- sdlc:auto:start drift -->
**Designed but missing:**

- POST /auth/password-reset/confirm
- POST /auth/password-reset/request

**Code only:**

- GET /auth/me
<!-- sdlc:auto:end drift -->

<!-- sdlc:auto:start source -->
Generated from commit `8c72b92`
<!-- sdlc:auto:end source -->
