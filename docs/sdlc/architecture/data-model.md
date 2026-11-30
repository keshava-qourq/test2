# Data Model

<!-- sdlc:auto:start entities -->
### users

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| email | citext | False | — | False |
| password_hash | text | False | — | False |
| email_confirmed | boolean | False | — | False |
| created_at | timestamptz | False | — | False |

### sessions

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| token | text | True | — | False |
| user_id | uuid | False | users.id | False |
| created_at | timestamptz | False | — | False |
| last_active_at | timestamptz | False | — | False |
| expires_at | timestamptz | False | — | False |

### notes

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| user_id | uuid | False | users.id | False |
| title | text | False | — | False |
| content | jsonb | False | — | False |
| content_text | text | False | — | True |
| search_tsv | tsvector | False | — | True |
| created_at | timestamptz | False | — | False |
| last_edited_at | timestamptz | False | — | False |

### tags

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| user_id | uuid | False | users.id | False |
| name | text | False | — | False |

### note_tags

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| note_id | uuid | True | notes.id | False |
| tag_id | uuid | True | tags.id | False |

### password_resets

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| token | text | True | — | False |
| user_id | uuid | False | users.id | False |
| expires_at | timestamptz | False | — | False |
| used | boolean | False | — | False |
<!-- sdlc:auto:end entities -->

<!-- sdlc:auto:start relationships -->
| Source | Target | Type |
|---|---|---|
| users | notes | one-to-many |
| users | tags | one-to-many |
| users | sessions | one-to-many |
| notes | note_tags | one-to-many |
| tags | note_tags | one-to-many |
<!-- sdlc:auto:end relationships -->

<!-- sdlc:auto:start er-diagram -->
```mermaid
erDiagram
  users {
    uuid id PK
    citext email
    text password_hash
    boolean email_confirmed
    timestamptz created_at
  }
  sessions {
    text token PK
    uuid user_id FK
    timestamptz created_at
    timestamptz last_active_at
    timestamptz expires_at
  }
  notes {
    uuid id PK
    uuid user_id FK
    text title
    jsonb content
    text content_text
    tsvector search_tsv
    timestamptz created_at
    timestamptz last_edited_at
  }
  tags {
    uuid id PK
    uuid user_id FK
    text name
  }
  note_tags {
    uuid note_id PK,FK
    uuid tag_id PK,FK
  }
  password_resets {
    text token PK
    uuid user_id FK
    timestamptz expires_at
    boolean used
  }
  users ||--o{ notes : "one-to-many"
  users ||--o{ tags : "one-to-many"
  users ||--o{ sessions : "one-to-many"
  notes ||--o{ note_tags : "one-to-many"
  tags ||--o{ note_tags : "one-to-many"
```
<!-- sdlc:auto:end er-diagram -->
