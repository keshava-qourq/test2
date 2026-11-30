<!-- sdlc:auto:start adr -->
# ADR-0003: Use PostgreSQL 16 for Database

Status: Accepted  
Date: 2026-11-30

## Context and Problem Statement

Which Database technology does the project use? Decided in architecture v1.

## Considered Options

- PostgreSQL 16
- MySQL
- SQLite

## Decision Outcome

Chosen option: PostgreSQL 16, because PostgreSQL 16 stores the strictly per-user relational data (users, notes with last-edited time, tags) and provides built-in full-text search over note title and content, so keyword search needs no separate search engine at this scale. Rich-text documents are stored as JSONB.

## Consequences

Full-text search uses a maintained tsvector column and GIN index; ranking is simpler than a dedicated search engine but ample for a modest consumer note app.
<!-- sdlc:auto:end adr -->