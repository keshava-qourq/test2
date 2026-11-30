# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-001 · approved · source: architecture:summary

test2 is a lightweight, responsive single-screen note app: React SPA with rich-text editor and auto-save, FastAPI backend with opaque-token sessions, PostgreSQL storage and full-text search, SendGrid email, all on AWS.

A React 19 SPA provides registration/sign-in, notes list, rich-text editor with auto-save and save-state indicator, keyword search and tag filtering. FastAPI 0.115 handles email/password auth via server-side opaque-token sessions, per-user note/tag CRUD, and keyword search using PostgreSQL's built-in full-text search. SendGrid sends confirmation/reset emails. SPA and API are served from two separate origins; the browser authenticates via an Authorization: Bearer token.

**Related:** REQ-TECH-STACK, REQ-SERVICES

### ARCH-002 · approved · source: architecture:component:spa

React Web App (React 19): the responsive single-page client.

Registration/sign-in forms, notes list, rich-text editor with auto-save and save-state indicator, keyword search box, tag create/apply/filter. Stores the session token and sends it as Authorization: Bearer on every API call.

**Related:** REQ-FEAT-WRITING, REQ-FEAT-SEARCH-TAGS, REQ-FEAT-USING-APP, REQ-NFR-006

### ARCH-003 · approved · source: architecture:component:api

Notes API (FastAPI 0.115): the backend service enforcing per-user data isolation.

Handles user registration, login, logout, session validation and expiry, per-user note CRUD, auto-save, tag management, and keyword search. Enforces that every request only reaches the signed-in user's own data.

**Related:** REQ-FEAT-ACCOUNTS, REQ-FEAT-NOTES-SYNC, REQ-NFR-005, REQ-NFR-004

### ARCH-004 · approved · source: architecture:component:db

PostgreSQL Database (PostgreSQL 16): system of record for users, sessions, notes and tags.

Stores users, server-side sessions, notes with last-edited time, tags and note-tag links. Provides built-in full-text search over note title and content. Enforces strict per-user data separation.

**Related:** REQ-NFR-001, REQ-NFR-005

### ARCH-005 · approved · source: architecture:component:email

Transactional Email (SendGrid): sends account-confirmation and password-reset emails.

SaaS email delivery to consumer inboxes, invoked by the API for registration confirmation and password reset flows.

**Related:** REQ-SERVICES

### ARCH-006 · approved · source: architecture:critical-path:Register and sign in

Registration/sign-in flow: hash password, create account, send confirmation email, return session token.

A new visitor registers with email and password; the password is hashed, the account is created, a confirmation email is sent, and a session token is returned so they are signed in. Duplicate email or invalid email/password is rejected with the field to correct.

**Related:** REQ-FEAT-ACCOUNTS, REQ-NFR-001, REQ-NFR-002, REQ-NFR-004

### ARCH-007 · approved · source: architecture:critical-path:Edit note with auto-save

Auto-save flow: SPA debounces edits and PATCHes the note; API verifies ownership and updates last-edited time.

A signed-in user edits a note; the SPA debounces changes and PATCHes the note. The API verifies the bearer token, confirms the note belongs to the user, saves content and updates last-edited time, and returns the save state.

**Related:** REQ-FEAT-WRITING

### ARCH-008 · approved · source: architecture:critical-path:Keyword search

Keyword search flow: full-text query scoped to the signed-in user's own notes.

A signed-in user types a keyword; the API runs a PostgreSQL full-text query scoped to the user's own notes and returns matches, or an empty result the SPA renders as a no-results message.

**Related:** REQ-FEAT-SEARCH-TAGS

### ARCH-009 · approved · source: architecture:entities

Data model: users, sessions, notes, tags, note_tags, password_resets.

- users: id, email, password_hash, email_confirmed, created_at
- sessions: token, user_id, created_at, last_active_at, expires_at
- notes: id, user_id, title, content, content_text, search_tsv, created_at, last_edited_at
- tags: id, user_id, name
- note_tags: note_id, tag_id
- password_resets: token, user_id, expires_at, used

**Related:** REQ-FEAT-NOTES-SYNC, REQ-FEAT-SEARCH-TAGS, REQ-NFR-001

### ARCH-010 · approved · source: architecture:endpoints

API surface covering auth, notes and tags.

- POST /auth/register - create account, hash password, send confirmation email, return session token; rejects duplicate email/invalid input naming the field.
- POST /auth/login - sign in, returns opaque session token; generic error on invalid credentials.
- POST /auth/logout - revoke bearer token server-side.
- POST /auth/password-reset/request - send reset email if address exists (always returns success to avoid leaking account existence).
- POST /auth/password-reset/confirm - set new password via valid reset token.
- GET /notes - list user's notes (title, last-edited time); supports ?q= full-text search and ?tag= filter; empty results drive no-results/empty state.
- POST /notes - create new empty note owned by the signed-in user.
- GET /notes/{id} - fetch own note; another user's note returns 404.
- PATCH /notes/{id} - update title/content (auto-save); updates last-edited time, returns save state.
- DELETE /notes/{id} - delete own note.
- GET /tags - list user's tags.
- POST /notes/{id}/tags - create (if new) and attach tag to a note.
- DELETE /notes/{id}/tags/{tag_id} - remove tag from a note.

**Related:** REQ-FEAT-ACCOUNTS, REQ-FEAT-NOTES-SYNC, REQ-FEAT-WRITING, REQ-FEAT-SEARCH-TAGS

### ARCH-011 · approved · source: architecture:deployment-nodes

Deployment topology on AWS: static SPA host, EC2 API server, RDS database, SendGrid email.

- Web SPA Host: React static site on S3 + CloudFront (static assets).
- API Server: FastAPI on EC2 (small instance), Python 3.12 + Uvicorn.
- Database: Amazon RDS for PostgreSQL 16.
- Email Service: SendGrid, SaaS HTTPS API.

**Related:** REQ-TECH-STACK

### ARCH-012 · approved · source: architecture:tech-decision:Frontend

Frontend: React 19 chosen over Vue and Svelte.

React 19 drives the single interactive screen - notes list plus a live rich-text editor with debounced auto-save and a save-state indicator - and has mature rich-text editor libraries ready to drop in. The SPA holds the opaque session token and sends it as a bearer header.

**Related:** REQ-TECH-STACK

### ARCH-013 · approved · source: architecture:tech-decision:Backend

Backend: FastAPI 0.115 chosen over Django REST Framework and Flask.

FastAPI 0.115 handles registration, login, session validation and per-user note/tag CRUD with minimal ceremony; Pydantic validation enforces input rules (email format, password minimums) and keeps each request scoped to its owner.

**Related:** REQ-TECH-STACK

### ARCH-014 · approved · source: architecture:tech-decision:Database

Database: PostgreSQL 16 chosen over MySQL and SQLite.

PostgreSQL 16 stores the strictly per-user relational data (users, notes with last-edited time, tags) and provides built-in full-text search over note title and content, so keyword search needs no separate search engine at this scale. Rich-text documents are stored as JSONB.

**Related:** REQ-TECH-STACK

### ARCH-015 · approved · source: architecture:tech-decision:Cloud

Cloud: AWS chosen over Google Cloud and Azure.

AWS hosts the whole product in one account - static SPA on S3/CloudFront, the FastAPI server on a small EC2 instance, and PostgreSQL on RDS - keeping the bill low while usage is light and leaving room to grow.

**Related:** REQ-TECH-STACK
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start building-blocks -->
## Building Block View

| ID | Name | Technology | Responsibility | Depends on |
|---|---|---|---|---|
| spa | React Web App | React 19 | Responsive single-page app: registration/sign-in forms, notes list, rich-text editor with auto-save and save-state indicator, keyword search box, tag create/apply/filter. Stores the session token and sends it as Authorization: Bearer on every API call. | api |
| api | Notes API | FastAPI 0.115 | FastAPI service: user registration, login, logout, session validation and expiry, per-user note CRUD, auto-save, tag management, keyword search. Enforces that every request only reaches the signed-in user's own data. | db, email |
| db | PostgreSQL Database | PostgreSQL 16 | Stores users, server-side sessions, notes with last-edited time, tags and note-tag links. Provides built-in full-text search over note title and content. Strict per-user data separation. | — |
| email | Transactional Email | SendGrid | Sends account-confirmation and password-reset emails to consumer inboxes. | — |

```mermaid
graph TD
  c_spa["React Web App"]
  c_api["Notes API"]
  c_db["PostgreSQL Database"]
  c_email["Transactional Email"]
  c_spa --> c_api
  c_api --> c_db
  c_api --> c_email
```
<!-- sdlc:auto:end building-blocks -->

<!-- sdlc:auto:start runtime -->
## Runtime View

### Register and sign in

A new visitor registers with email and password; the password is hashed, the account is created, a confirmation email is sent, and a session token is returned so they are signed in. Duplicate email or invalid email/password is rejected with the field to correct.

- **Components:** spa, api, db, email
- **Modules:** auth_router, auth_service, password_hasher, session_service, email_client
- **Key functions:** register(email, password), hash_password(password), create_session(user_id), send_confirmation_email(email, token)

```mermaid
sequenceDiagram
  participant U as Browser
  participant A as Notes API
  participant D as PostgreSQL
  participant E as SendGrid
  U->>A: POST /auth/register email and password
  A->>D: check email exists
  D-->>A: not found
  A->>A: hash password
  A->>D: insert user
  A->>D: insert session token
  A->>E: send confirmation email
  A-->>U: 201 session token in body
```

### Edit note with auto-save

A signed-in user edits a note; the SPA debounces changes and PATCHes the note. The API verifies the bearer token, confirms the note belongs to the user, saves content and updates last-edited time, and returns the save state.

- **Components:** spa, api, db
- **Modules:** session_middleware, notes_router, notes_service
- **Key functions:** validate_session(token), update_note(user_id, note_id, title, content), touch_last_edited(note_id)

```mermaid
sequenceDiagram
  participant U as Browser
  participant A as Notes API
  participant D as PostgreSQL
  U->>A: PATCH /notes/id with Bearer token
  A->>A: validate session token
  A->>D: select note where id and owner is user
  D-->>A: note row
  A->>D: update content and last_edited_at
  A-->>U: 200 saved state
```

### Keyword search

A signed-in user types a keyword; the API runs a PostgreSQL full-text query scoped to the user's own notes and returns matches, or an empty result the SPA renders as a no-results message.

- **Components:** spa, api, db
- **Modules:** session_middleware, notes_router, search_service
- **Key functions:** validate_session(token), search_notes(user_id, query)

```mermaid
sequenceDiagram
  participant U as Browser
  participant A as Notes API
  participant D as PostgreSQL
  U->>A: GET /notes?q=keyword with Bearer token
  A->>A: validate session token
  A->>D: full-text search where owner is user
  D-->>A: matching notes
  A-->>U: 200 results list
```
<!-- sdlc:auto:end runtime -->

<!-- sdlc:auto:start deployment-view -->
## Deployment View

| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| Web SPA Host | React static site (S3 + CloudFront) | Static assets | CDN-distributed | dev |
| API Server | FastAPI on EC2 (small instance) | Python 3.12 + Uvicorn | Single small instance for dev | dev |
| Database | Amazon RDS for PostgreSQL 16 | PostgreSQL 16 | Single small instance, encrypted at rest | dev |
| Email Service | SendGrid | SaaS HTTPS API | Managed | dev |

| Source | Target | Protocol |
|---|---|---|
| Web SPA Host | API Server | HTTPS |
| API Server | Database | TLS/PostgreSQL |
| API Server | Email Service | HTTPS |

```mermaid
graph LR
  n_Web_SPA_Host["Web SPA Host<br/>React static site (S3 + CloudFront)"]
  n_API_Server["API Server<br/>FastAPI on EC2 (small instance)"]
  n_Database["Database<br/>Amazon RDS for PostgreSQL 16"]
  n_Email_Service["Email Service<br/>SendGrid"]
  n_Web_SPA_Host -->|"HTTPS"| n_API_Server
  n_API_Server -->|"TLS/PostgreSQL"| n_Database
  n_API_Server -->|"HTTPS"| n_Email_Service
```
<!-- sdlc:auto:end deployment-view -->

<!-- sdlc:auto:start decisions -->
## Architecture Decisions

| Layer | Choice | ADR |
|---|---|---|
| Frontend | React 19 | [ADR-0001](adr/frontend.md) |
| Backend | FastAPI 0.115 | [ADR-0002](adr/backend.md) |
| Database | PostgreSQL 16 | [ADR-0003](adr/database.md) |
| Cloud | AWS | [ADR-0004](adr/cloud.md) |
<!-- sdlc:auto:end decisions -->

<!-- sdlc:auto:start links -->
## Related Documents

- [Data Model](data-model.md)
- [API Specification](api/openapi.yaml)
- [Architecture Decision Records](adr/README.md)
<!-- sdlc:auto:end links -->
