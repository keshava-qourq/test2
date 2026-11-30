# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Email and password registration and sign-in so each user has a private account.

Covers account creation, sign-in, sign-out, and session security as checkable outcomes. Assumption: authentication uses email/password only; no social login or SSO.

**Related:** US-001, US-002, US-003

### EPIC-002 · approved · source: planning:EPIC-002

Each user sees only their own notes, available on any device after sign-in.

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

### SPRINT-1 · approved · source: plan:Sprint 1; dev:sprint-build

Sprint 1 goal: stand up registration, sign-in, sign-out/session expiry, and basic note creation. Capacity 20.

Plan states the sprint goal covers registration, sign-in, sign-out/session expiry, and basic note creation (US-001, US-002, US-003, US-006). Development's ticket list also assigns US-016 (free-to-use) to Sprint 1, which is not mentioned in the sprint goal text -- recorded here as given, noting the discrepancy between the stated goal and the ticket assignment.

**Related:** US-001, US-002, US-003, US-006, US-016

### SPRINT-2 · approved · source: plan:Sprint 2; dev:sprint-build

Sprint 2 goal: complete the note lifecycle (edit, delete, list) and enforce per-user privacy and cross-device access. Capacity 20.

Development's ticket list confirms this sprint covers US-004 (per-user privacy), US-005 (cross-device access), US-007 (edit), US-009 (delete), US-010 (notes list) -- consistent with the stated goal.

**Related:** US-004, US-005, US-007, US-009, US-010

### SPRINT-3 · approved · source: plan:Sprint 3

Sprint 3 goal: add auto-save, rich text formatting and keyword search. Capacity 20.

Goal text names auto-save (US-008), rich text formatting (US-011) and keyword search (US-012); no development or test data yet exists for this sprint.

**Related:** US-008, US-011, US-012

### SPRINT-4 · approved · source: plan:Sprint 4

Sprint 4 goal: add tags, tag filtering, and finish responsive layout polish. Capacity 20.

Goal text names tags (US-013), tag filtering (US-014) and responsive layout polish (US-015); no development or test data yet exists for this sprint.

**Related:** US-013, US-014, US-015
<!-- sdlc:auto:end narrative -->
