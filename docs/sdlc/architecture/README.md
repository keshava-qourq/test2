# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-OVERVIEW · approved · source: architecture:summary

test2 is a lightweight, responsive single-screen note-taking web app: a React SPA for editing/search/tagging, a FastAPI backend for auth and per-user note/tag CRUD, PostgreSQL for storage and full-text search, and SendGrid for transactional email, all hosted on AWS.

Architecture v1, approved. React 19 SPA provides a rich-text note editor with auto-save, notes list, keyword search and tag filtering. FastAPI 0.115 backend handles email/password registration and sign-in via server-side opaque-token sessions, stores private per-user notes/tags in PostgreSQL 16, and uses PostgreSQL's built-in full-text search for keyword lookup. SendGrid sends account-confirmation and password-reset emails. Runs on AWS with the SPA and API served from two separate origins; browser authenticates via Authorization: Bearer tokens.

### ARCH-COMP-SPA · approved · source: architecture:components:spa

The React 19 web app is the sole client surface: registration/sign-in forms, notes list, rich-text editor with auto-save and save-state indicator, keyword search, and tag create/apply/filter.

Component: React Web App (React 19). Responsive single-page app providing registration/sign-in forms, notes list, rich-text editor with auto-save and a save-state indicator, keyword search box, and tag create/apply/filter controls. Stores the session token client-side and sends it as an Authorization: Bearer header on every API call.

### ARCH-COMP-API · approved · source: architecture:components:api

The FastAPI backend implements user registration, login/logout, session validation, per-user note/tag CRUD, auto-save, and keyword search, enforcing that each request only touches the signed-in user's own data.

Component: Notes API (FastAPI 0.115). Handles user registration, login, logout, session validation and expiry, per-user note CRUD, auto-save, tag management, and keyword search. Enforces that every request only reaches the signed-in user's own data.

### ARCH-COMP-DB · approved · source: architecture:components:db

PostgreSQL stores users, sessions, notes, tags and note-tag links, with built-in full-text search over note title/content and strict per-user data separation.

Component: PostgreSQL Database (PostgreSQL 16). Stores users, server-side sessions, notes with last-edited time, tags, and note-tag links. Provides built-in full-text search over note title and content. Strict per-user data separation is a design requirement.

### ARCH-COMP-EMAIL · approved · source: architecture:components:email

SendGrid sends transactional account-confirmation and password-reset emails to users.

Component: Transactional Email (SendGrid). Sends account-confirmation and password-reset emails to consumer inboxes.

### ARCH-FLOW-REGISTER · approved · source: architecture:critical_paths:Register and sign in

Registration hashes the password, creates the account, sends a confirmation email, and returns a session token so the user is signed in; duplicate email or invalid email/password is rejected with the offending field named.

Critical path: Register and sign in. A new visitor registers with email and password; the password is hashed, the account is created, a confirmation email is sent, and a session token is returned so they are signed in. Duplicate email or invalid email/password is rejected with the field to correct.

### ARCH-FLOW-AUTOSAVE · approved · source: architecture:critical_paths:Edit note with auto-save

The SPA debounces note edits and PATCHes the note; the API verifies the bearer token and note ownership, saves content, updates last-edited time, and returns save state.

Critical path: Edit note with auto-save. A signed-in user edits a note; the SPA debounces changes and PATCHes the note. The API verifies the bearer token, confirms the note belongs to the user, saves content and updates last-edited time, and returns the save state.

### ARCH-FLOW-SEARCH · approved · source: architecture:critical_paths:Keyword search

Keyword search runs a PostgreSQL full-text query scoped to the user's own notes, returning matches or an empty result that the SPA renders as a no-results message.

Critical path: Keyword search. A signed-in user types a keyword; the API runs a PostgreSQL full-text query scoped to the user's own notes and returns matches, or an empty result the SPA renders as a no-results message.

### ARCH-DATA-MODEL · approved · source: architecture:entities

Data model covers users, sessions, notes, tags, note-tag links, and password resets.

Entities: users (id, email, password_hash, email_confirmed, created_at); sessions (token, user_id, created_at, last_active_at, expires_at); notes (id, user_id, title, content, content_text, search_tsv, created_at, last_edited_at); tags (id, user_id, name); note_tags (note_id, tag_id); password_resets (token, user_id, expires_at, used).

### ARCH-API-ENDPOINTS · approved · source: architecture:endpoints

The API exposes auth endpoints (register, login, logout, password reset request/confirm) and note/tag endpoints (list/create/fetch/update/delete notes with search and tag filter, tag list/attach/remove).

POST /auth/register - create account, hash password, send confirmation email, return session token; rejects duplicate email and invalid email/password naming the field. POST /auth/login - sign in, returns opaque session token; invalid credentials return a generic error not revealing which field was wrong. POST /auth/logout - revokes the bearer token server-side. POST /auth/password-reset/request - sends reset email if address exists; always returns success to avoid leaking account existence. POST /auth/password-reset/confirm - sets new password using a valid reset token. GET /notes - lists user's notes (title, last-edited time); supports ?q= full-text search and ?tag= filter; empty results drive no-results/empty state. POST /notes - creates a new empty note owned by the signed-in user. GET /notes/{id} - fetches one of the user's own notes; another user's note returns 404. PATCH /notes/{id} - updates title/content for auto-save, updates last-edited time, returns save state. DELETE /notes/{id} - deletes one of the user's own notes. GET /tags - lists the user's tags. POST /notes/{id}/tags - creates (if new) and attaches a tag to a note. DELETE /notes/{id}/tags/{tag_id} - removes a tag from a note.

### ARCH-DEPLOYMENT-TOPOLOGY · approved · source: architecture:deployment_nodes

The SPA is served as static assets from S3+CloudFront, the API runs on a small EC2 instance under Uvicorn/Python 3.12, PostgreSQL 16 runs on RDS, and SendGrid is consumed as a SaaS HTTPS API.

Deployment nodes: Web SPA Host - React static site (S3 + CloudFront), static assets. API Server - FastAPI on EC2 (small instance), Python 3.12 + Uvicorn. Database - Amazon RDS for PostgreSQL 16. Email Service - SendGrid, SaaS HTTPS API.

### ARCH-TECH-FRONTEND · approved · source: architecture:technology_decisions:Frontend

React 19 was chosen over Vue and Svelte for the single interactive screen (notes list plus live rich-text editor with debounced auto-save and save-state indicator) and mature rich-text editor library availability.

Decision: Frontend = React 19 (alternatives considered: Vue, Svelte). Rationale: React 19 drives the single interactive screen -- notes list plus a live rich-text editor with debounced auto-save and a save-state indicator -- and has mature rich-text editor libraries ready to drop in. The SPA holds the opaque session token and sends it as a bearer header.

### ARCH-TECH-BACKEND · approved · source: architecture:technology_decisions:Backend

FastAPI 0.115 was chosen over Django REST Framework and Flask to handle auth and per-user CRUD with minimal ceremony, using Pydantic validation for input rules and per-owner scoping.

Decision: Backend = FastAPI 0.115 (alternatives considered: Django REST Framework, Flask). Rationale: FastAPI 0.115 handles registration, login, session validation and per-user note/tag CRUD with minimal ceremony, and its Pydantic validation enforces input rules (email format, password minimums) and keeps each request scoped to its owner.

### ARCH-TECH-DATABASE · approved · source: architecture:technology_decisions:Database

PostgreSQL 16 was chosen over MySQL and SQLite to store per-user relational data and provide built-in full-text search over note title and content, avoiding a separate search engine at this scale.

Decision: Database = PostgreSQL 16 (alternatives considered: MySQL, SQLite). Rationale: PostgreSQL 16 stores the strictly per-user relational data (users, notes with last-edited time, tags) and provides built-in full-text search over note title and content, so keyword search needs no separate search engine at this scale. Rich-text documents are stored as JSONB.

### ARCH-TECH-CLOUD · approved · source: architecture:technology_decisions:Cloud

AWS was chosen over Google Cloud and Azure to host the SPA (S3/CloudFront), API (small EC2 instance) and database (RDS) in one account, keeping costs low while leaving room to grow.

Decision: Cloud = AWS (alternatives considered: Google Cloud, Azure). Rationale: AWS hosts the whole product in one account -- static SPA on S3/CloudFront, the FastAPI server on a small EC2 instance, and PostgreSQL on RDS -- keeping the bill low while usage is light and leaving room to grow.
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
