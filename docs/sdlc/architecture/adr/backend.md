<!-- sdlc:auto:start adr -->
# ADR-0002: Use FastAPI 0.115 for Backend

Status: Accepted  
Date: 2026-11-30

## Context and Problem Statement

Which Backend technology does the project use? Decided in architecture v1.

## Considered Options

- FastAPI 0.115
- Django REST Framework
- Flask

## Decision Outcome

Chosen option: FastAPI 0.115, because FastAPI 0.115 handles registration, login, session validation and per-user note/tag CRUD with minimal ceremony, and its Pydantic validation enforces input rules (email format, password minimums) and keeps each request scoped to its owner.

## Consequences

Being lightweight, cross-cutting concerns like session expiry and ownership checks are implemented explicitly in middleware/services rather than provided by a batteries-included framework.
<!-- sdlc:auto:end adr -->