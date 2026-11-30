# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Email and password registration and sign-in so each user has a private account, covering account creation, sign-in, sign-out, and session security.

Assumption: authentication uses email/password only; no social login or SSO.

**Related:** US-001, US-002, US-003

### EPIC-002 · approved · source: planning:EPIC-002

Each user sees only their own notes, and those notes are available on any device after sign-in.

Assumption: no note sharing or collaboration between users; standard data protection at modest consumer scale with no sector-specific compliance.

**Related:** US-004, US-005

### EPIC-003 · approved · source: planning:EPIC-003

Core note lifecycle: creating, editing with auto-save, and deleting notes, plus a notes list.

Assumption: the notes list shows title and last-edited time.

**Related:** US-006, US-007, US-008, US-009, US-010

### EPIC-004 · approved · source: planning:EPIC-004

Notes are written in rich text with bold, lists and headings.

Assumption: image and file attachments inside notes are out of scope.

**Related:** US-011

### EPIC-005 · approved · source: planning:EPIC-005

Users find notes by keyword search and organise them with their own tags/labels.

Assumption: notes are organised with user-created tags/labels rather than nested folders.

**Related:** US-012, US-013, US-014

### EPIC-006 · approved · source: planning:EPIC-006

Delivered as a responsive web application usable on desktop and mobile browsers.

Assumption: responsive web app only; no native mobile or desktop apps. Assumption: the app is free to use with no payment, billing or subscription features.

**Related:** US-015, US-016

### SPRINT-1 · approved · source: planning:Sprint 1

Stand up registration, sign-in, sign-out/session expiry, and basic note creation.

Capacity: 20 points. Plan version 1, approved. Tickets confirmed against this sprint by the development run: US-001, US-002, US-003, US-006, US-016.

**Related:** EPIC-001, EPIC-003, US-001, US-002, US-003, US-006, US-016

### SPRINT-2 · approved · source: planning:Sprint 2

Complete the note lifecycle (edit, delete, list) and enforce per-user privacy and cross-device access.

Capacity: 20 points. Plan version 1, approved. Tickets confirmed against this sprint by the development run: US-004, US-005, US-007, US-009, US-010.

**Related:** EPIC-002, EPIC-003, US-004, US-005, US-007, US-009, US-010

### SPRINT-3 · approved · source: planning:Sprint 3

Add auto-save, rich text formatting and keyword search.

Capacity: 20 points. Plan version 1, approved. No development-run ticket data available yet to confirm exact story assignment for this sprint.

**Related:** EPIC-003, EPIC-004, EPIC-005

### SPRINT-4 · approved · source: planning:Sprint 4

Add tags, tag filtering, and finish responsive layout polish.

Capacity: 20 points. Plan version 1, approved. No development-run ticket data available yet to confirm exact story assignment for this sprint.

**Related:** EPIC-005, EPIC-006
<!-- sdlc:auto:end narrative -->
