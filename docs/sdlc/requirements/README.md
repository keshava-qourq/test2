# Product Requirements

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Summary

### REQ-STACK · approved · source: requirements:technology_stack

Product owner approved a fixed technology stack: FastAPI backend, AWS cloud, PostgreSQL 16 database, React 19 frontend. Each choice is tied to the app's needs for per-user data isolation, built-in full-text search, and a rich auto-saving editor.

Backend: FastAPI 0.115 -- lightweight Python framework for register/login, per-user note CRUD, search and tags; automatic request validation helps enforce per-user data isolation. Cloud: AWS -- single account hosts app server, PostgreSQL, and email at low cost for a free consumer app at modest scale. Database: PostgreSQL 16 -- structured relational data (accounts, notes with last-edited time, tags) with strict per-user separation; built-in full-text search removes need for a separate search engine. Frontend: React 19 -- suited to an interactive, constantly-updating single screen (notes list + live editor) with auto-save and rich-text formatting; mature rich-text editor libraries available. Instruction: design against exactly these, do not substitute.

### REQ-SERVICES · approved · source: requirements:services

One external service is approved: SendGrid for transactional email, required because sign-in is email/password-based (account confirmation and password reset).

Email: SendGrid (SaaS), env var SENDGRID_API_KEY. Rationale: email/password sign-in requires reliable delivery of account confirmation and password-reset emails to ordinary consumer inboxes (Gmail, Outlook) without running a mail server; a bounced reset email would lock users out. API keys needed by this app: SENDGRID_API_KEY (placeholder only, e.g. <sendgrid-api-key>, must never be stored or shown as a real value).

### REQ-SCOPE · approved · source: requirements:scope

Delivery scope is lightweight: email/password notes app with private per-user notes, rich text, search, and tags. Attachments and note sharing/collaboration are explicitly excluded.

In scope: email/password registration and sign-in (no social login or SSO); private per-user notes visible only to owner; create/edit/delete notes; auto-save while typing; rich text formatting (bold, lists, headings); notes list with title and last-edited time; keyword search across notes; user-created tags/labels; notes available across a user's devices after sign-in; responsive desktop/mobile layout; free to use with no payment or subscription features. Out of scope -- do not design or build: image and file attachments inside notes; sharing notes with or collaborating with other users.

### REQ-FEAT-SIGNIN · approved · source: requirements:functional:Sign-in & accounts

Covers account registration, sign-in, and sign-out/session-expiry behavior, including validation and generic failure messaging.

Register with email and password: refused with field-specific correction message if email already registered or email/password format invalid; otherwise account created and user signed in. Sign in to an account: valid email/password takes user to notes list; wrong email or password refused with a message that does not reveal which field was incorrect. Sign out and session expiry: sign-out ends session immediately; a session inactive beyond the configured expiry period becomes invalid; in both cases user must sign in again before viewing or editing notes.

### REQ-FEAT-SYNC · approved · source: requirements:functional:My notes & sync

Ensures notes are strictly private to their owner and stay in sync across a user's devices after sign-in.

See only my own notes: signed-in user sees only their own notes, never another user's; attempting to open another user's note by direct reference is refused. Access notes across devices: after signing in on any device, user can read/edit their notes; the latest saved version from one device is available on another signed-in device after refresh or reopen.

### REQ-FEAT-WRITING · approved · source: requirements:functional:Writing notes

Covers the core note-authoring experience: creating, editing, auto-saving, deleting, listing, and formatting notes, with no attachment option.

Create a note: new empty note opens ready for title/content; once content is saved it appears in the notes list. Edit a note: changes to title/content are kept when note is reopened. Auto-save while typing: changes save automatically without a save button; auto-saved content persists through close/reopen; UI shows current save state during and after saving. Delete a note: deletion requires confirmation; note is removed from list and does not reappear on reopen. View the notes list: list shows title and last-edited time reflecting most recent change; empty state invites creating the first note when there are no notes. Format note content: bold, lists, and headings are applied in the editor and preserved after saving/closing/reopening; no image or file attachment option is offered.

### REQ-FEAT-SEARCHTAGS · approved · source: requirements:functional:Search & tags

Covers keyword search across a user's own notes and user-created tags for organizing and filtering notes.

Search notes by keyword: typing a keyword lists only the user's own notes whose title or content match; clear no-results message when nothing matches; clearing the search box restores the full list. Create and apply tags: user creates named tags and attaches them to notes; a tag becomes available to apply to other notes; a tag can be removed from a note. Filter notes by tag: selecting a tag lists only notes carrying it; clearing the filter restores the full notes list.

### REQ-FEAT-USINGAPP · approved · source: requirements:functional:Using the app

Covers the responsive layout across device sizes and the app's free, no-payment usage model.

Responsive layout: layout adapts so notes list and editor suit both wide desktop and narrow mobile screens, with all core actions usable on both. Free to use: all features usable without payment; user is never prompted to pay, enter billing details, or subscribe.

### REQ-NFR-001 · approved · source: requirements:nfr:NFR-001

Passwords must be stored only in hashed form, never in plain text.

[security] Stored account data must never expose a usable password; hashing is required for all stored passwords.

### REQ-NFR-002 · approved · source: requirements:nfr:NFR-002

Registration must enforce minimum password requirements and tell the user which field to correct if rejected.

[security] A password not meeting stated minimum requirements must be rejected at registration, with a message indicating which field needs correction. Related to the registration story (US-001).

### REQ-NFR-003 · approved · source: requirements:nfr:NFR-003

Sign-out must end a session immediately, and inactive sessions must expire after a configured period.

[security] Signing out ends the session immediately; a session inactive beyond the configured expiry period becomes invalid. In both cases, the user must sign in again before viewing or editing notes. Related to the sign-out/session-expiry story (US-003).

### REQ-NFR-004 · approved · source: requirements:nfr:NFR-004

Sign-in failure messages must not reveal whether the email or password was incorrect.

[security] When sign-in fails, the shown message must not indicate which of email or password was wrong. Related to the sign-in story (US-002).

### REQ-NFR-005 · approved · source: requirements:nfr:NFR-005

Notes must remain private to their owning account; direct-reference access to another user's note must be refused.

[privacy] A signed-in user must only ever see and open notes belonging to their own account; any attempt to open another user's note via direct reference must be refused. Related to the 'see only my own notes' story (US-004).

### REQ-NFR-006 · approved · source: requirements:nfr:NFR-006

The app must be fully usable on both desktop and mobile web browsers, with all core actions available as layout adapts.

[compatibility] App must be fully usable on desktop and mobile browsers, with all core actions remaining available as the layout adapts to screen size. Related to the responsive layout story (US-015).

### REQ-NFR-007 · approved · source: requirements:nfr:NFR-007

An accepted-risk NFR: this product provides only standard data protection, with no sector-specific or industry regulatory compliance.

[compliance] (accepted risk) For this modest-scale consumer product, notes are kept private per user under standard data protection only; no sector-specific or industry regulatory compliance (e.g. HIPAA, PCI, SOC2) is provided or claimed. This is an explicit, accepted scope limitation, not an oversight.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start summary -->
**Requirements version:** v2  
**Delivery scope:** lightweight  
**Approved:** 2026-12-24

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

### US-017: Toggle password visibility on registration screen

**Priority:** low

> As a new visitor registering for an account, I want to toggle my password between hidden and visible while typing it on the Create Account screen, so that I can check I typed it correctly before I submit the registration form.

| ID | Given | When | Then |
|---|---|---|---|
| AC-037 | I am on the registration page | the page loads | the password field is masked by default and shows an eye icon inside the field |
| AC-038 | the password field is masked and I have typed a password | I click the eye icon | the password field displays my typed password as plain text and the icon changes to indicate it is now visible |
| AC-039 | the password field is currently showing as plain text | I click the eye icon again | the password field returns to masked display |
| AC-040 | I have toggled the password to visible | I submit the registration form | the value submitted is unchanged and registration proceeds exactly as before (AC-001/AC-002/AC-003 still apply) |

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
