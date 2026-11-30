<!-- sdlc:auto:start adr -->
# ADR-0001: Use React 19 for Frontend

Status: Accepted  
Date: 2026-11-30

## Context and Problem Statement

Which Frontend technology does the project use? Decided in architecture v1.

## Considered Options

- React 19
- Vue
- Svelte

## Decision Outcome

Chosen option: React 19, because React 19 drives the single interactive screen -- notes list plus a live rich-text editor with debounced auto-save and a save-state indicator -- and has mature rich-text editor libraries ready to drop in. The SPA holds the opaque session token and sends it as a bearer header.

## Consequences

A client-rendered SPA needs the API base URL injected at build/deploy via VITE_API_BASE_URL and cannot use cookie sessions across its separate origin from the API.
<!-- sdlc:auto:end adr -->