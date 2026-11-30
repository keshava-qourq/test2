# Product Requirements

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Summary

### REQ-TECH-001 · approved · source: requirements:technology-stack

Product owner approved the exact technology stack: FastAPI backend, AWS cloud, PostgreSQL database, React frontend.

- Backend: FastAPI 0.115 -- lightweight Python framework for registration/login, per-user note CRUD, search and tags; automatic request validation helps keep users scoped to their own data.
- Cloud: AWS -- single account hosts app server, PostgreSQL database and email at low cost for a modest-scale free app, with room to grow.
- Database: PostgreSQL 16 -- structured per-user data (accounts, notes with last-edited time, tags) with built-in full-text search, avoiding a separate search engine.
- Frontend: React 19 -- responsive single-page app for the live auto-saving rich-text editor; mature rich-text editor libraries available.

### REQ-SVC-001 · approved · source: requirements:services

One external service approved: SendGrid for transactional email, needed because auth is email/password-based.

- Email: SendGrid (SaaS, env var SENDGRID_API_KEY) -- sends account-confirmation and password-reset emails reliably to consumer inboxes (Gmail, Outlook) without running a mail server.
- Required API key: SENDGRID_API_KEY (value must be set as <your-sendgrid-api-key>, never hard-coded).

### REQ-SCOPE-001 · approved · source: requirements:scope

Delivery scope is lightweight: a private single-user-per-account notes app with search and tags, explicitly excluding attachments and collaboration.

In scope: email/password registration and sign-in (no social login/SSO); private per-user notes; create/edit/delete notes; auto-save; rich text (bold, lists, headings); notes list with title and last-edited time; keyword search; user-created tags; cross-device sync after sign-in; responsive desktop/mobile layout; free to use with no payment features.
Out of scope -- not to be designed or built: image/file attachments inside notes; sharing or collaborating on notes with other users.

### REQ-FEAT-001 · approved · source: requirements:feature:Sign-in & accounts

Email/password registration, sign-in, and session management (sign-out and expiry).

- Register with email and password: rejects duplicate email or invalid email/password with field-specific message; otherwise creates account and signs user in.
- Sign in: correct email/password signs user in to notes list; wrong email or password gives a generic refusal that does not reveal which field was wrong.
- Sign out and session expiry: sign-out ends session immediately; inactivity beyond the configured period also invalidates the session; either case requires signing in again before viewing or editing notes.

### REQ-FEAT-002 · approved · source: requirements:feature:My notes & sync

Notes are strictly private per user and stay in sync across a user's devices.

- See only my own notes: a signed-in user sees only their own notes; direct-reference attempts to open another user's note are refused.
- Access notes across devices: after sign-in on any device, the latest saved version of a note created/edited elsewhere is available on refresh or reopen.

### REQ-FEAT-003 · approved · source: requirements:feature:Writing notes

Core note lifecycle: create, edit, auto-save, delete, list, and rich-text formatting, with no attachments.

- Create a note: opens empty, ready for title/content; appears in the list once it has content and is saved.
- Edit a note: title/content changes are retained on reopen.
- Auto-save while typing: saves automatically with no save button; shows current save state; content present after close/reopen.
- Delete a note: requires confirmation; removed from list and does not reappear after reopening the app.
- View the notes list: shows title and last-edited time (reflecting the most recent change); empty state invites creating the first note when there are no notes.
- Format note content: bold, lists, headings shown in the editor and preserved after save/close/reopen; no image or file attachment option offered.

### REQ-FEAT-004 · approved · source: requirements:feature:Search & tags

Keyword search across a user's own notes, plus user-created tags for organizing and filtering notes.

- Search notes by keyword: lists only the user's own notes whose title or content match; clear no-results message when nothing matches; clearing the search box restores the full list.
- Create and apply tags: user-created named tags attach to notes and become available for other notes; a tag can be removed from a note.
- Filter notes by tag: selecting a tag lists only notes carrying it; clearing the filter restores the full list.

### REQ-FEAT-005 · approved · source: requirements:feature:Using the app

App is a responsive web app usable on desktop and mobile, and is entirely free with no payment features.

- Responsive layout: notes list and editor re-flow between wide desktop and narrow mobile screens; all core actions remain usable on both.
- Free to use: all features usable without payment; user is never prompted to pay, enter billing details, or subscribe.

### NFR-001 · approved · source: requirements:NFR-001

[security] Passwords must be stored hashed, never in plain text.

A stored account must never expose a usable password; passwords are stored only in hashed form.

### NFR-002 · approved · source: requirements:NFR-002

[security] Registration must enforce password minimum requirements.

Registration must reject a password that does not meet the stated minimum requirements and tell the user which field needs correcting.

### NFR-003 · approved · source: requirements:NFR-003

[security] Sessions must end on sign-out and on inactivity expiry.

Signing out ends the session immediately; a session inactive beyond the configured expiry period becomes invalid. In both cases, the user must sign in again before viewing or editing notes.

### NFR-004 · approved · source: requirements:NFR-004

[security] Sign-in failure messages must not reveal which field was wrong.

When sign-in fails, the message shown must not reveal whether the email or the password was incorrect.

### NFR-005 · approved · source: requirements:NFR-005

[privacy] Notes must be strictly private to their owner.

A signed-in user must only ever see and open notes belonging to their own account; any attempt to open another user's note by direct reference must be refused.

### NFR-006 · approved · source: requirements:NFR-006

[compatibility] App must be fully usable on both desktop and mobile browsers.

All core actions must remain available as the layout adapts to the screen size, on both desktop and mobile web browsers.

### NFR-007 · approved · source: requirements:NFR-007

[compliance] Accepted risk: only standard data protection is provided, no sector-specific regulatory compliance.

For this modest-scale consumer product, notes are kept private per user under standard data protection only; no sector-specific or industry regulatory compliance (e.g. HIPAA, PCI) is provided or claimed. This is an accepted risk, not a gap to remediate.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start summary -->
**Requirements version:** v1  
**Delivery scope:** lightweight  
**Approved:** 2026-11-26

**Capabilities in scope:** Email and password registration and sign-in, Private per-user notes visible only to their owner, Create, edit and delete notes, Auto-save while typing, Rich text formatting (bold, lists, headings), Notes list showing title and last-edited time, Keyword search across notes, User-created tags/labels for organising notes, Notes available across a user's devices after sign-in, Responsive layout for desktop and mobile browsers, Email/password login only, no social login or SSO, Free to use, with no payment or subscription features

**Approved technology stack:**

| Layer | Choice | Rationale |
|---|---|---|
| backend | FastAPI | The server here has a modest, well-defined job: register and log in users, save and fetch each person's own notes, and keep keyword search and tags working. FastAPI is a lightweight Python framework that does exactly this without ceremony, and its automatic request validation helps enforce that every user only ever reaches their own private notes. |
| cloud | AWS | A free consumer app at modest scale needs a dependable, low-cost place to run that can grow if it catches on. AWS covers all of it -- the app server, the PostgreSQL database, and email -- in one account, so you are not stitching together multiple vendors for a small product, and its small instances keep the monthly bill low while usage is light. |
| database | PostgreSQL | Everything your app stores -- user accounts, notes with their last-edited time, and tags -- is structured, related data that must stay strictly separated per user, which is exactly what PostgreSQL is built for. It also does the keyword search across note text itself (built-in full-text search), so at your modest consumer scale you do not need a separate search engine to make notes findable. |
| frontend | React | Your product is a responsive web app that people use on both desktop and phone browsers, with a live editing surface that auto-saves and formats rich text (bold, lists, headings). React is well suited to that kind of interactive, constantly-updating single screen, and the mature rich-text editors your note editor needs (the toolbar, keyboard shortcuts, formatting) are readily available for it, so you aren't building that from scratch. |
<!-- sdlc:auto:end summary -->

<!-- sdlc:auto:start epics -->
## EPIC-001: Account Registration and Authentication

Email and password registration and sign-in so each user has a private account. Covers account creation, sign-in, sign-out, and session security as checkable outcomes. Assumption: authentication uses email/password only; no social login or SSO.

### US-001: Register with email and password

**Priority:** critical

> As a new visitor, I want to create an account using my email address and a password, so that I can start keeping my own private notes.

| ID | Given | When | Then |
|---|---|---|---|
| AC-001 | I am on the registration page and have not registered before | I submit a valid email address and a password such as <choose-a-password> | my account is created and I am signed in |
| AC-002 | I enter an email address that is already registered | I submit the registration form | registration is rejected and I am told the email is already in use |
| AC-003 | I submit the registration form | I provide an invalid email format or a password that does not meet the stated minimum requirements | registration is rejected and I am shown which field needs correcting |
| AC-004 | my account has just been created | the account is stored | my password is stored only in hashed form and never in plain text |

### US-002: Sign in to an existing account

**Priority:** critical

> As a registered user, I want to sign in with my email and password, so that I can access my notes.

| ID | Given | When | Then |
|---|---|---|---|
| AC-005 | I have a registered account | I submit my correct email and password | I am signed in and taken to my notes list |
| AC-006 | I have a registered account | I submit an incorrect email or password | sign-in is refused and I am shown a message that does not reveal which field was wrong |

### US-003: Sign out and session expiry

**Priority:** high

> As a signed-in user, I want my session to end when I sign out or after it expires, so that others cannot reach my notes on a device I have left.

| ID | Given | When | Then |
|---|---|---|---|
| AC-007 | I am signed in | I choose to sign out | my session ends and I must sign in again to reach my notes |
| AC-008 | I am signed in | my session has been inactive beyond the configured expiry period | the session is no longer valid and I am required to sign in again before viewing or editing notes |

## EPIC-002: Private Per-User Notes and Cross-Device Sync

Each user sees only their own notes, and those notes are available on any device after sign-in. Assumption: no note sharing or collaboration between users; standard data protection at modest consumer scale with no sector-specific compliance.

### US-004: See only my own notes

**Priority:** critical

> As a signed-in user, I want my notes to be visible only to me, so that my personal content stays private.

| ID | Given | When | Then |
|---|---|---|---|
| AC-009 | I am signed in | I open my notes list | I see only notes that belong to my account and no notes belonging to any other user |
| AC-010 | a note belongs to another user | I attempt to open it by any direct reference | access is refused and the note is not shown |

### US-005: Access my notes across devices

**Priority:** high

> As a user with more than one device, I want my notes to be available after I sign in on any device, so that I can read and edit them wherever I am.

| ID | Given | When | Then |
|---|---|---|---|
| AC-011 | I created or edited a note on one device | I sign in on another device | the current version of that note is available to me |
| AC-012 | I edit a note and it is saved on one device | I refresh or reopen the app on another signed-in device | the latest saved content is shown |

## EPIC-003: Create, Edit, Auto-Save and Delete Notes

Core note lifecycle: creating, editing with auto-save, and deleting notes, plus a notes list. Assumption: the notes list shows title and last-edited time.

### US-006: Create a note

**Priority:** critical

> As a signed-in user, I want to create a new note, so that I can capture my thoughts.

| ID | Given | When | Then |
|---|---|---|---|
| AC-013 | I am signed in | I choose to create a new note | an empty note opens ready for me to type a title and content |
| AC-014 | I have typed content into a new note | the note is saved | it appears in my notes list |

### US-007: Edit a note

**Priority:** critical

> As a signed-in user, I want to edit an existing note, so that I can keep its content up to date.

| ID | Given | When | Then |
|---|---|---|---|
| AC-015 | I have an existing note | I open it and change its title or content | the updated content is retained when I reopen the note |

### US-008: Auto-save while typing

**Priority:** high

> As a signed-in user, I want my changes to be saved automatically as I type, so that I do not lose work if I navigate away or close the tab.

| ID | Given | When | Then |
|---|---|---|---|
| AC-016 | I am editing a note | I pause or continue typing | my changes are saved automatically without me pressing a save button |
| AC-017 | my changes have been auto-saved | I close and reopen the note | the auto-saved content is present |
| AC-018 | I am editing a note | a save is in progress or has completed | the interface indicates the current save state |

### US-009: Delete a note

**Priority:** high

> As a signed-in user, I want to delete a note I no longer need, so that my notes list stays relevant.

| ID | Given | When | Then |
|---|---|---|---|
| AC-019 | I have a note | I delete it and confirm the action | the note is removed from my notes list |
| AC-020 | I have deleted a note | I reopen the app | the deleted note no longer appears |

### US-010: View the notes list

**Priority:** high

> As a signed-in user, I want a list of my notes showing title and last-edited time, so that I can find and reopen the note I want.

| ID | Given | When | Then |
|---|---|---|---|
| AC-021 | I have one or more notes | I open my notes list | each note shows its title and the time it was last edited |
| AC-022 | I edit a note | I return to the notes list | that note's last-edited time reflects the most recent change |
| AC-023 | I have no notes yet | I open my notes list | I see an empty state inviting me to create my first note |

## EPIC-004: Rich Text Formatting

Notes are written in rich text with bold, lists and headings. Assumption: image and file attachments inside notes are out of scope.

### US-011: Format note content with rich text

**Priority:** high

> As a signed-in user, I want to apply bold text, lists and headings in my notes, so that I can structure my content clearly.

| ID | Given | When | Then |
|---|---|---|---|
| AC-024 | I am editing a note | I apply bold, a list, or a heading to selected text | the formatting is shown in the editor |
| AC-025 | I have formatted a note | I save, close and reopen it | the bold, list and heading formatting is preserved |
| AC-026 | I am editing a note | I attempt to add an image or file attachment | no attachment option is offered, as attachments are not supported |

## EPIC-005: Keyword Search and Tag Organisation

Users find notes by keyword search and organise them with their own tags/labels. Assumption: notes are organised with user-created tags/labels rather than nested folders.

### US-012: Search notes by keyword

**Priority:** high

> As a signed-in user, I want to search my notes by keyword, so that I can quickly find a note by its content or title.

| ID | Given | When | Then |
|---|---|---|---|
| AC-027 | I have notes containing a given word | I enter that word in the search box | only my notes whose title or content match the keyword are listed |
| AC-028 | no note matches my search term | I run the search | I am shown a clear no-results message |
| AC-029 | I clear the search box | the search is reset | my full notes list is shown again |

### US-013: Create and apply tags

**Priority:** medium

> As a signed-in user, I want to create my own tags and apply them to notes, so that I can group related notes.

| ID | Given | When | Then |
|---|---|---|---|
| AC-030 | I am viewing or editing a note | I add a new tag of my own naming | the tag is attached to the note and available to apply to other notes |
| AC-031 | a note has one or more tags | I remove a tag from the note | the tag is no longer associated with that note |

### US-014: Filter notes by tag

**Priority:** medium

> As a signed-in user, I want to view notes that carry a particular tag, so that I can focus on one topic at a time.

| ID | Given | When | Then |
|---|---|---|---|
| AC-032 | I have notes with various tags | I select a tag to filter by | only my notes carrying that tag are listed |
| AC-033 | I am filtering by a tag | I clear the filter | my full notes list is shown again |

## EPIC-006: Responsive Web Delivery

Delivered as a responsive web application usable on desktop and mobile browsers. Assumption: responsive web app only; no native mobile or desktop apps. Assumption: the app is free to use with no payment, billing or subscription features.

### US-015: Use the app on desktop and mobile browsers

**Priority:** high

> As a user on any device, I want the app layout to adapt to my screen size, so that I can read and edit notes comfortably on desktop or mobile.

| ID | Given | When | Then |
|---|---|---|---|
| AC-034 | I open the app in a desktop browser | the page loads | the notes list and editor are laid out for a wide screen and are fully usable |
| AC-035 | I open the app in a mobile browser | the page loads | the layout adapts to the narrow screen and all core actions remain usable |

### US-016: Use the app free of charge

**Priority:** medium

> As a user, I want to use all features without any payment, so that I am not asked to pay or subscribe.

| ID | Given | When | Then |
|---|---|---|---|
| AC-036 | I am using the app | I register, create notes, search, or use any feature | I am never prompted to pay, enter billing details, or subscribe |
<!-- sdlc:auto:end epics -->
