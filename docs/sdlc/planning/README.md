# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Email/password registration and sign-in so each user has a private account, covering account creation, sign-in, sign-out, and session security.

Assumption stated: authentication uses email/password only; no social login or SSO.

**Related:** US-001, US-002, US-003

### EPIC-002 · approved · source: planning:EPIC-002

Each user sees only their own notes, and those notes are available on any device after sign-in.

Assumption stated: no note sharing or collaboration between users; standard data protection at modest consumer scale with no sector-specific compliance.

**Related:** US-004, US-005

### EPIC-003 · approved · source: planning:EPIC-003

Core note lifecycle: creating, editing with auto-save, and deleting notes, plus a notes list.

Assumption stated: the notes list shows title and last-edited time.

**Related:** US-006, US-007, US-008, US-009, US-010

### EPIC-004 · approved · source: planning:EPIC-004

Notes are written in rich text with bold, lists and headings.

Assumption stated: image and file attachments inside notes are out of scope.

**Related:** US-011

### EPIC-005 · approved · source: planning:EPIC-005

Users find notes by keyword search and organise them with their own tags/labels.

Assumption stated: notes are organised with user-created tags/labels rather than nested folders.

**Related:** US-012, US-013, US-014

### EPIC-006 · approved · source: planning:EPIC-006

Delivered as a responsive web application usable on desktop and mobile browsers.

Assumption stated: responsive web app only, no native mobile or desktop apps. Assumption stated: the app is free to use with no payment, billing or subscription features.

**Related:** US-015, US-016

### SPRINT-1 · approved · source: plan:SPRINT-1 (v1)

First sprint of the approved v1 plan: stand up registration, sign-in, sign-out/session expiry, and basic note creation.

Capacity: 20 points. Items: US-001 Register with email and password (5 pts, backend-agent); US-002 Sign in to an existing account (3 pts, backend-agent); US-003 Sign out and session expiry (5 pts, backend-agent); US-006 Create a note (3 pts, backend-agent). Parent epics EPIC-001 and EPIC-003 listed as unassigned epic-level items with no points.

**Related:** EPIC-001, EPIC-003, US-001, US-002, US-003, US-006

### SPRINT-2 · approved · source: plan:SPRINT-2 (v1)

Second sprint: complete the note lifecycle (edit, delete, list) and enforce per-user privacy and cross-device access.

Capacity: 20 points. Items: US-004 See only my own notes (5 pts, backend-agent); US-005 Access my notes across devices (3 pts, qa-agent); US-007 Edit a note (3 pts, backend-agent); US-009 Delete a note (3 pts, frontend-agent); US-010 View the notes list (3 pts, frontend-agent). Parent epics EPIC-002 and EPIC-003 listed as unassigned epic-level items with no points.

**Related:** EPIC-002, EPIC-003, US-004, US-005, US-007, US-009, US-010

### SPRINT-3 · approved · source: plan:SPRINT-3 (v1)

Third sprint: add auto-save, rich text formatting and keyword search.

Capacity: 20 points. Items: US-008 Auto-save while typing (5 pts, frontend-agent); US-011 Format note content with rich text (8 pts, frontend-agent) with four sub-tasks: US-011-T1 Integrate rich text editor into the note editor (frontend-agent), US-011-T2 Wire toolbar and keyboard shortcuts (frontend-agent), US-011-T3 Persist formatted content via note update endpoint (frontend-agent), US-011-T4 Verify formatting persistence and absence of attachment controls (qa-agent); US-012 Search notes by keyword (5 pts, backend-agent). Parent epics EPIC-003, EPIC-004, EPIC-005 listed as unassigned epic-level items with no points.

**Related:** EPIC-003, EPIC-004, EPIC-005, US-008, US-011, US-012

### SPRINT-4 · approved · source: plan:SPRINT-4 (v1)

Fourth sprint: add tags, tag filtering, and finish responsive layout polish.

Capacity: 20 points. Items: US-013 Create and apply tags (5 pts, backend-agent); US-014 Filter notes by tag (3 pts, frontend-agent); US-015 Use the app on desktop and mobile browsers (5 pts, frontend-agent); US-016 Use the app free of charge (1 pt, frontend-agent). Parent epics EPIC-005 and EPIC-006 listed as unassigned epic-level items with no points.

**Related:** EPIC-005, EPIC-006, US-013, US-014, US-015, US-016
<!-- sdlc:auto:end narrative -->
