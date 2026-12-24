# Sprint Plan

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start sprints -->
## Sprint 1: Sprint 1

Stand up registration, sign-in, sign-out/session expiry, and basic note creation

Capacity: 20 points · Committed: 17

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-001 | Story | Register with email and password | 5 | backend-agent | — |
| US-002 | Story | Sign in to an existing account | 3 | backend-agent | US-001 |
| US-003 | Story | Sign out and session expiry | 5 | backend-agent | US-002 |
| US-006 | Story | Create a note | 3 | backend-agent | US-002 |
| US-016 | Story | Use the app free of charge | 1 | frontend-agent | — |

## Sprint 2: Sprint 2

Complete the note lifecycle (edit, delete, list) and enforce per-user privacy and cross-device access

Capacity: 20 points · Committed: 17

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-004 | Story | See only my own notes | 5 | backend-agent | US-002, US-006 |
| US-005 | Story | Access my notes across devices | 3 | qa-agent | US-004 |
| US-007 | Story | Edit a note | 3 | backend-agent | US-006 |
| US-009 | Story | Delete a note | 3 | frontend-agent | US-006 |
| US-010 | Story | View the notes list | 3 | frontend-agent | US-006 |

## Sprint 3: Sprint 3

Add auto-save, rich text formatting and keyword search

Capacity: 20 points · Committed: 21

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-008 | Story | Auto-save while typing | 5 | frontend-agent | US-007 |
| US-011 | Story | Format note content with rich text | 8 | frontend-agent | US-007 |
| ↳ US-011-T1 | Task | Integrate rich text editor into the note editor | — | frontend-agent | — |
| ↳ US-011-T2 | Task | Wire toolbar and keyboard shortcuts | — | frontend-agent | — |
| ↳ US-011-T3 | Task | Persist formatted content via note update endpoint | — | frontend-agent | — |
| ↳ US-011-T4 | Task | Verify formatting persistence and absence of attachment controls | — | qa-agent | — |
| US-012 | Story | Search notes by keyword | 5 | backend-agent | US-010 |
| US-017 | Story | Toggle password visibility on registration screen | 2 | frontend-agent | — |
| ↳ US-017-T1 | Task | Add eye icon and toggle state to password input | — | frontend-agent | — |
| ↳ US-017-T2 | Task | Style and accessibility pass for the toggle control | — | frontend-agent | — |
| ↳ US-017-T3 | Task | Test toggle behaviour | — | qa-agent | — |
| US-018 | Story | Add border styling to Create Account input fields | 1 | frontend-agent | — |
| ↳ US-018-T1 | Task | Add CSS border to input fields | — | frontend-agent | — |
| ↳ US-018-T2 | Task | Visual regression check | — | qa-agent | — |

## Sprint 4: Sprint 4

Add tags, tag filtering, and finish responsive layout polish

Capacity: 20 points · Committed: 13

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-013 | Story | Create and apply tags | 5 | backend-agent | US-006 |
| US-014 | Story | Filter notes by tag | 3 | frontend-agent | US-013 |
| US-015 | Story | Use the app on desktop and mobile browsers | 5 | frontend-agent | US-010, US-007 |

## Unscheduled

_Nothing unscheduled._
<!-- sdlc:auto:end sprints -->
