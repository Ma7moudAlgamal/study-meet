# StudyMeet — Product Requirements Document

**Version:** 2.7 (Incorporates review feedback — supersedes v2.6, v2.5, v2.4, v2.3, v2.2, v2.1, v2.0, and v1.0)
**Document Owner:** Product & Engineering
**Status:** Ready for Engineering Handoff

**Changelog (v1.0 → v2.0):** Removed the restricted-user/reduced-capability state and the member join-poll workflow, replacing both with a warning-and-suspension enforcement model. Removed host-control decentralization — a session always has exactly one host, with a defined succession rule. Removed request-to-join/host-approval — joining is now a single, atomically-validated instant action. Protected joined members' commitments by restricting when a host may cancel. Clarified gender-specific session eligibility for "Prefer not to say" users. Added email notifications for key lifecycle events. Added an audit-logging and moderation-review model. Updated success metrics, QA/testing requirements, and the engineering roadmap accordingly.

**Changelog (v2.0 → v2.1):** The session's Course field is a single-select (a session is for exactly one course), not a multi-select. Full sessions no longer appear in feed queries (no waitlist feature in v1); a session already on-screen may still update to a `Full` badge in real time, and a direct link to a full session's detail page still works. Removed the host's first name from the feed session card (kept on the detail page). Removed the in-app link to UTM's booking portal entirely — booking fields are informational only. Replaced the v2.0 "mark session as unable to proceed" recovery action with a simpler rule: a session that can't proceed is dissolved by members leaving one at a time, and once it's empty it is deleted outright (no reason/explanation required or recorded) — this also reverts the "closure, not deletion" stance from v2.0 for this case. Suspensions/bans are now a full account-level lockout: a suspended or banned user cannot reach any page or make any call anywhere in the app, is shown a dedicated banned page/response with their reinstatement date (or permanent-ban status) and an appeal option, and is immediately removed from every session they're currently part of, including ones they host (triggering the normal host-succession/dissolution rules). Added permanent bans as an available outcome for the most severe, proven violations (e.g. sexual harassment), alongside temporary suspensions and warnings.

**Changelog (v2.1 → v2.2):** Clarified that the admin-configurable session booking window applies to both the selected date and start time, is enforced by the database on creation and rescheduling, and does not retroactively alter existing sessions when changed.

**Changelog (v2.2 → v2.3):** A session's gender preference is now fixed at creation and can no longer be edited by the host (removed from the editable-details list in §3.5.1 and from the significant-change notification in §3.10), so that no already-joined member can become ineligible for a session they are in. A user's own gender is now set once at onboarding and cannot be changed by the user afterward (§3.1, §3.7). Both rules are enforced at the database layer. Added an admin support action to correct a user's gender on request (§3.7.1), with a new `/admin/users` page, an audited `admin_set_user_gender` RPC that also removes the user from sessions they are no longer eligible for, and a matching email notification (§3.10).

**Changelog (v2.3 → v2.4):** The booking name and exact room of a UTM booking are now shown only to the session's members (§3.2, §3.3), enforced at the database layer. Everyone else who can see the session still sees that a room is booked, and in which building.

**Changelog (v2.4 → v2.5):** Sign-in uses a 6-digit one-time code sent by email instead of a magic link (§3.1). Codes work across devices and browsers, and can't be used up by mail scanners that open links. Who can sign in is unchanged.

**Changelog (v2.5 → v2.6):** Added a feedback form (§3.11), saved to the database. Suspended and banned users can use it from the Banned page, which is the one exception to the full lockout (AUTH-9, §3.9.2) besides the appeal form.

**Changelog (v2.6 → v2.7):** The feed leaves out sessions the user hosts or has joined (§3.3). They're listed in My Sessions (§3.4).

---

## 1. Product Vision & Goals

### 1.1 Executive Summary

StudyMeet is a web application built exclusively for University of Toronto Mississauga (UTM) students to organize and join time-bound, course-specific study sessions — in person or online. The product is deliberately narrow in scope: it is not a social network, a messaging app, or a tutoring marketplace. Its single unit of value is the **study session**: a specific course, studied at a specific place, at a specific time, by a small group of students who opted in.

### 1.2 Problem Statement

Students at UTM who want to study with classmates currently rely on ad-hoc, low-trust channels — course Discord servers, WhatsApp group chats, or Reddit posts — to find study partners. These channels are noisy, unstructured, not scoped to verified UTM students, and offer no lightweight way to coordinate logistics (time, location, group size) or to feel safe about who shows up. There is no purpose-built tool for "I need to study CSC207 with someone this Thursday."

### 1.3 Core Value Proposition

- **Verified-community trust by default.** Access is gated by `@mail.utoronto.ca`, so every user is a real UTM student — no manual moderation required to establish baseline trust.
- **Zero noise.** No feed of posts, no followers, no profiles to browse — only actionable, time-bound study sessions, scoped strictly to the courses a student is actually enrolled in so the feed never fills with irrelevant sessions.
- **Simple, predictable session control.** A session always has exactly one host with a defined, deterministic succession rule if they leave. Joining is instant once eligibility and capacity are satisfied — no pending states, no voting.
- **Protected commitments.** Once someone else has joined a session, the host can no longer unilaterally cancel it — their only path is to hand off host status by leaving (§3.5). If the group genuinely can't make a session work, there's no special "cancel" action for that — it simply dissolves as members leave one by one (§3.5.4).
- **Built-in safety mechanisms.** Gender-preference filtering and a structured reporting/review system give students — particularly women — control over who they study with, backed by a progressive, reviewed enforcement model (warnings, temporary suspensions, and permanent bans for the most severe proven violations) that locks a violating account out of the entire app while it's active, with a built-in appeal path.

### 1.4 Success Metrics (v1 / Closed Beta → Public Launch)

Signups and sessions-created are tracked as supporting context, but the metrics that actually define success are whether people reliably organize and attend study sessions together:

| Metric | Target |
|---|---|
| Sessions that reach `Completed` (vs. `Cancelled`/abandoned) | Tracked as the primary outcome metric; no fixed v1 target, but the ratio must be visible and reviewed weekly during beta |
| Sessions joined by someone other than the host | ≥ 10 during closed beta, with several reaching `Completed` |
| Repeat participation (a user joining or hosting a 2nd session after completing a 1st) | Tracked as a baseline retention signal |
| P0 bugs at public launch (data loss, auth bypass, double-booked capacity, crashes) | 0 |
| Organic (non-invited) session created post-launch | ≥ 1 within first 48 hours |
| Verified-violation and suspension rate | Tracked as a baseline trust & safety signal — not a growth metric |
| UTM community channels posted to at launch | ≥ 3 |

Notifications and moderation are support systems for this loop, not substitutes for it — they are not treated as success metrics in their own right (see §3.9, §3.10, §8).

### 1.5 Explicit Non-Goals (Out of Scope for v1)

- Notes, file, or recording sharing within sessions
- Recurring or repeating sessions
- Friends/following system or any social graph
- In-app video or voice calls
- Real-time integration with UTM's official room-booking system — and no in-app link to UTM's booking portal either; the booking fields in §3.2 are purely informational text the host enters, with no link-out and no verification
- Waitlists for a full session — once a session reaches capacity, a user simply cannot join; there is no queueing mechanism in v1 (§3.3, §3.4)
- Gamification, points, badges, or any public user ratings/reputation scores
- Push notifications of any kind (email notifications for a defined set of lifecycle events **are** in scope — see §3.10 — but push is not)
- Multi-campus support (UTM only at launch)
- Automated/AI-based violation detection (reports are reviewed by a human before any enforcement — see §3.8)
- Dark mode
- Avatar/profile photo upload
- Request-to-join / host-approval gating, a decentralized/voting control model, and a reduced-capability "restricted user" state — all removed in v2.0 in favor of the simpler models in §3.4, §3.5, and §3.9. These must not be reintroduced in another form for v1 (see §8).

---

## 2. Target Audience & Personas

### 2.1 Primary Audience

Verified students holding an active `@mail.utoronto.ca` email address. No other population can access the product — this is enforced at both the UI and the authentication layer.

### 2.2 Personas

#### Persona A — "The Organizer" (Session Host)
- **Profile:** A student who knows they need focused study time before a midterm or assignment deadline and is willing to set the plan.
- **Goals:** Quickly post a session with the right course, time, and location; keep the group small and on-topic; retain the ability to manage their own session without it being taken over or voted on by the group, while knowing they can't just discard it once others have committed.
- **Pain points today:** No single place to post a study call that's scoped to real, verified classmates; group chats get cluttered with unrelated chatter; no lightweight way to cap group size.

#### Persona B — "The Joiner" (Session Participant)
- **Profile:** A student looking for an existing study group for a course they're already enrolled in.
- **Goals:** Find a session for their course, at a convenient time/location, with available spots; join instantly with no pending-approval wait; know who else is attending before committing; trust that the session won't be cancelled out from under them once they've joined.
- **Pain points today:** Scattered, low-signal sources (Reddit, course Discords) with no filtering by course, time, or availability, and no safety controls.

#### Persona C — "The Safety-Conscious Student" (often, but not exclusively, female students)
- **Profile:** A student who wants the above, but with control over the gender composition of the group before agreeing to meet.
- **Goals:** Discover and join only sessions matching a gender preference; have a straightforward way to report a bad experience without it becoming a public spectacle; trust that reports are actually reviewed, not just counted.
- **Pain points today:** No existing study-coordination tool offers any control over group composition or a structured, private way to report misconduct.

---

## 3. Complete Feature Specifications

### 3.1 Access & Authentication

**Feature summary:** The entire application is gated behind a `@mail.utoronto.ca` email address, verified by a one-time code that Supabase Auth sends to that address. There is no password. No manual verification step exists or is needed — the domain restriction *is* the verification.

**User Stories:**

- *As a prospective user, I want to sign in using only my UTM email, so that I don't need to create or remember a password.*
- *As the product, I want to reject any email that is not `@mail.utoronto.ca`, so that the community stays verified and trusted.*

**Functional Requirements:**

| ID | Requirement |
|---|---|
| AUTH-1 | Sign-in accepts an email address and sends a 6-digit one-time code to it via Supabase Auth. The user types the code on the sign-in page to sign in. |
| AUTH-2 | Email domain is validated as exactly `@mail.utoronto.ca` on the client form **and** independently re-validated server-side (Supabase Auth hook/trigger) before a session is issued. |
| AUTH-3 | `@utoronto.ca` (without the `mail.` subdomain) is explicitly rejected — it is a distinct, non-qualifying domain. |
| AUTH-4 | A spoofed address that merely contains the substring "utoronto" (e.g. `person@fakeutoronto.ca`) must be rejected; validation checks the full qualifying domain suffix, not a substring match. |
| AUTH-5 | On successful first sign-in, a `users` row is created server-side (trigger or onboarding API route). The signup email is stored as the user's notification email (see §3.10). |
| AUTH-6 | Session persistence: reopening or refreshing the app keeps the user authenticated without sending a new code. |
| AUTH-7 | Unauthenticated requests to any protected route redirect to sign-in. |
| AUTH-8 | A user who has not completed onboarding is redirected to onboarding before reaching any other route, on every request, until complete. |
| AUTH-9 | A user whose account is currently suspended or banned (`is_suspended = true` — see §3.9.2) is, on **every** request — page navigation or API/mutation call, with no exception — served a dedicated Banned page/response instead of the normally requested route or action. This check runs before and supersedes AUTH-8's onboarding redirect, and is enforced both at the application-routing layer (so the UI never renders anything else) and independently at the database layer (so a direct API call cannot bypass it either — see §5.3). The Banned page itself may send an appeal (§3.9.5) or feedback (§3.11); nothing else is allowed. |
| AUTH-10 | A code works once and expires after 10 minutes. The email contains the code and no sign-in link, because a mail scanner that opens a link can use up the code. The user can request a new code after a short wait. |

**Onboarding (runs once, on first login):**

| Field | Type | Required |
|---|---|---|
| First name | Text | Yes |
| Last name | Text | Yes |
| Gender | Enum: Male / Female / Prefer not to say. Set once here and **cannot be changed by the user afterward**; an admin can correct it on request (see §3.7 for eligibility rules, the immutability rule, §3.7.1 for admin correction, and a flagged open decision on adding Non-binary) | Yes |
| Enrolled courses | Multi-select combobox, populated from a predetermined, maintained course catalog (not free text) | Yes, at least 1 (max 6 — see COURSE-LIMIT) |

**Acceptance Criteria:**

- **Given** a user enters a `@mail.utoronto.ca` address, **when** they submit the sign-in form, **then** a 6-digit code is emailed and, once they enter it, the user is authenticated and routed to onboarding (if incomplete) or the feed (if complete).
- **Given** a user enters a wrong, expired or already-used code, **when** they submit it, **then** they are not signed in, and see a clear message and a way to request a new code.
- **Given** a user enters a non-qualifying email (`@utoronto.ca`, `@gmail.com`, or a spoofed domain), **when** they submit, **then** the request is rejected with a clear error, both client-side and at the Supabase Auth layer (verified independently — a direct API call bypassing the client must also fail).
- **Given** an authenticated user with incomplete onboarding, **when** they attempt to navigate to any other route, **then** they are redirected back to onboarding.
- **Given** a suspended or banned user, **when** they navigate to any route or make any API call (including, for example, loading the feed, viewing a session they're not even a part of, or calling an unrelated read-only endpoint), **then** they are served the Banned page/response instead, with no exceptions.

### 3.2 Session Creation

**Feature summary:** The single form from which all app activity originates. Creating a session also auto-enrolls the host as the first accepted member. A session always has exactly one host (§3.5) — there is no group-size threshold that changes this.

**Fields:**

| Field | Type | Constraints |
|---|---|---|
| Session title | Text | Required; must contain at least one non-whitespace character |
| Course | Single-select combobox, populated from the predetermined course catalog | **Restricted to courses the user is enrolled in** — the course picker only offers the user's own `user_courses` rows as selectable options; a course the user is not enrolled in cannot be selected, client-side or server-side. A session is for exactly one course — this is a single selection, not a multi-select (contrast with the multi-select "Enrolled courses" field at onboarding, §3.1, where a user lists several courses they take). |
| Date & start time | Date/time picker | Must resolve to a future timestamp and be no later than `N_SESSION_BOOKING_WINDOW_MONTHS` calendar months from now (default: 3, admin-configurable). The picker must disable dates and start times beyond the current limit; the database remains authoritative for direct API calls and stale forms. |
| Estimated end time | Time picker | Must be after start time and no more than `N_SESSION_LENGTH_CAP` hours after the start (default: 5 hours, admin-configurable). The elapsed-time limit applies across midnight; e.g. 10 p.m. to 2 a.m. is a valid 4-hour session. |
| Location | Dropdown | UTM preset list (Kaneff Library, Maanjiwenendamowinan, IB building, etc.) + "Off-campus" + "Online" |
| UTM booking included | Checkbox (boolean) | Independent of the Location field — indicates the host has already reserved an official UTM study room through UTM's own booking portal. When checked, three additional fields become **required** (see below). |
| Booking name | Text (conditionally required) | Required only if "UTM booking included" is checked — the name/reference of the reservation as it appears on UTM's booking confirmation |
| Exact room | Text (conditionally required) | Required only if "UTM booking included" is checked — the specific room number/identifier booked |
| Building | Dropdown/text (conditionally required) | Required only if "UTM booking included" is checked — the UTM building the room is located in |
| Available spots | Stepper | Integer, 1–6 inclusive |
| Gender preference | Enum | **Open to all genders** (renamed from "Mixed" — see §3.7) / Women only / Men only. Fixed at creation — cannot be edited afterward (§3.7) |
| Optional note | Textarea | Max ~200 characters, with live character counter |

There is no "approval setting" field in v2.0 — request-to-join/host-approval has been removed (§3.4). Every session is instant-join, subject to eligibility and capacity.

**UTM Booking Field Logic:** The "UTM booking included" checkbox and the Location field are independent — a session can be held at any preset location (or off-campus/online) regardless of whether an official UTM room reservation backs it. When the checkbox is checked, the form must not submit unless booking name, exact room, and building are all populated; the app does not verify these against UTM's booking system and does not link out to it either (no API integration, no link-out — see §5.5) — the fields are purely informational text so attendees know where to go. The building is shown to everyone who can see the session; the booking name and exact room are shown only to its members, once they have joined (§3.3).

**Business Rules (Database-Enforced — see §5 and §6):**

| ID | Rule |
|---|---|
| SESSION-TITLE-REQUIRED | Every session must have a title containing at least one non-whitespace character. A database trigger returns a specific error and `NOT NULL`/`CHECK` constraints independently prevent invalid writes, including direct API calls. |
| SESSION-LENGTH-CAP | `ends_at` must be after `starts_at` and the elapsed duration must not exceed `N_SESSION_LENGTH_CAP` hours, an admin-configurable positive integer in `app_settings` (default: 5). Enforced by a database trigger and restrictive RLS policies on insert/update. The duration is elapsed time, so crossing midnight does not reset the limit. |
| SESSION-BOOKING-WINDOW | `starts_at` must be no later than the current time plus `N_SESSION_BOOKING_WINDOW_MONTHS` calendar months, an admin-configurable positive integer in `app_settings` (default: 3). Enforced by a database trigger and restrictive RLS policies on insert/update; changing the setting applies to future creates and time edits without altering existing sessions. |
| SESSION-CAP-1 | A user may have a **maximum of `N_HOST_CAP` active/upcoming hosted sessions** at any time, where `N_HOST_CAP` is an admin-configurable value stored in a system settings table (default: 2). Enforced via a server-side check on `study_sessions` insert, reading the current `N_HOST_CAP` value at evaluation time. See SESSION-CAP-ADMIN below. |
| SESSION-CAP-2 | A user may have a **maximum of `N_TOTAL_CAP` active/upcoming total sessions** (hosted + joined, combined) at any time, where `N_TOTAL_CAP` is an admin-configurable value (default: 4). Enforced via the same atomic membership check described in §3.4/§5.3, reading the current `N_TOTAL_CAP` value at evaluation time. See SESSION-CAP-ADMIN below. |
| SESSION-CAP-ADMIN | Both `N_HOST_CAP` and `N_TOTAL_CAP` live in a single-row (or keyed) `app_settings` table editable only from the admin interface. Changing a value takes effect immediately for all future mutation checks — no deployment required. Existing sessions/memberships that already exceed a newly lowered cap are **not** retroactively removed; the new cap only blocks further creates/joins until the user's count falls back under it. |
| SUSPENSION-GATE | A suspended/banned user never actually reaches this form — AUTH-9 (§3.1) redirects them to the Banned page on every request. This rule is retained as a database-level check anyway (rejecting the insert if `is_suspended = true`), purely as defense in depth so a direct API call can't bypass the application-layer gate. |
| COURSE-ENROLLED-ONLY | A session may only be created for a course the host is currently enrolled in (i.e. has a row in `user_courses`). The course picker on `/sessions/new` is restricted client-side to the user's own enrolled courses, and the restriction is re-validated server-side on submit so it cannot be bypassed via a direct API call. |
| SESSION-OVERLAP | A user cannot create or join a session whose time window overlaps any other active session they are already hosting or participating in. Overlap condition: `NewStarts < ExistingEnds AND NewEnds > ExistingStarts`. Violation aborts the transaction with a schedule-conflict error. |
| SESSION-FUTURE | `starts_at` must be strictly in the future at creation and at any later edit. Enforced via a `BEFORE INSERT OR UPDATE OF starts_at` trigger. |
| ROOM-BOOKING-REQUIRED | If "UTM booking included" is checked at creation or edit, booking name, exact room, and building must all be non-empty. Enforced client-side and re-validated server-side; violation blocks submission with field-level errors. |
| COURSE-LIMIT | A student may have a **maximum of 6 enrolled courses** at any time (mirrors real academic term limits). Enforced via a `BEFORE INSERT` trigger on the `user_courses` table that blocks a 7th row. Course values themselves are constrained to the official course catalog (see §5.2) — not free text. |
| HOST-AUTO-MEMBER | On session creation, the host is automatically inserted as an `'Accepted'` row in `session_members` via an `AFTER INSERT` trigger (`auto_add_host_to_members`) — the host is never a bystander to their own session. |

**User Stories:**

- *As a student, I want to create a session only for a course I'm enrolled in, so sessions stay relevant to real classmates in that course.*
- *As a student, I want to give my study session a title, so classmates can quickly understand its focus.*
- *As a student, I want the app to prevent scheduling too far in advance, so session times remain relevant; an admin can adjust the booking window without a deployment.*
- *As a student, I want to be stopped from double-booking myself, so I don't accidentally commit to two overlapping sessions.*
- *As the product, I want to cap how many sessions one student can host or join at once — with that cap adjustable by an admin — so the platform doesn't get flooded by one user's unused sessions as usage patterns change.*
- *As a host who already reserved an official UTM room, I want to record exactly which booking, room, and building it is, so joiners know precisely where to go.*

**Acceptance Criteria:**

- **Given** `N_SESSION_LENGTH_CAP = 5`, **when** a session is submitted with an elapsed duration of exactly 5 hours, **then** it is accepted; a duration longer than 5 hours is rejected, including when it crosses midnight.
- **Given** `N_SESSION_BOOKING_WINDOW_MONTHS = 3`, **when** a session start is at or before the three-calendar-month boundary, **then** creation is allowed; a start beyond that boundary is rejected on insert and update, including through direct API calls.
- **Given** an admin changes `N_SESSION_BOOKING_WINDOW_MONTHS`, **when** a user creates or edits a session, **then** the new booking window is enforced immediately without changing existing sessions.
- **Given** a session starts at 10 p.m. and ends at 2 a.m. the next day, **when** the 4-hour session is submitted under a 5-hour cap, **then** it is accepted.
- **Given** an admin changes `N_SESSION_LENGTH_CAP`, **when** a session is created or its times are updated, **then** the new cap is enforced immediately without changing existing sessions.
- **Given** a session insert or title edit with a null, empty, or whitespace-only title, **when** it reaches the database, **then** it is rejected with a specific title-required error.
- **Given** a logged-in user submitting a valid session title, **when** the session is created, **then** the title is stored on the new `study_sessions` row.
- **Given** a logged-in, non-suspended user under the current `N_HOST_CAP` and `N_TOTAL_CAP`, **when** they submit a valid creation form for a course they are enrolled in, **then** a `study_sessions` row is created, the host is auto-inserted into `session_members` as `'Accepted'`, and the user is redirected to `/sessions/[id]`.
- **Given** a user who already hosts the maximum allowed sessions under the current `N_HOST_CAP`, **when** they attempt to create one more, **then** the request is rejected at the database layer with a clear, specific error (not a generic failure).
- **Given** a suspended or banned user, **when** they attempt to load `/sessions/new` at all, **then** they are redirected to the Banned page before the form ever renders (AUTH-9); a direct API call to create a session is separately rejected at the database layer as well.
- **Given** the course picker on `/sessions/new`, **when** it renders, **then** it only lists courses the user is enrolled in; attempting to submit a course outside that list via a direct API call is rejected server-side.
- **Given** a user attempting to create a session that overlaps an existing active session's time window, **then** the creation is blocked with a schedule-conflict error identifying the time overlap.
- **Given** a form submitted with a past start time, **then** it is rejected with a clear, field-level error.
- **Given** "UTM booking included" is checked but booking name, exact room, or building is left blank, **then** submission is blocked with field-level errors for each missing field.
- **Given** a form submitted with missing required fields, **then** each missing field surfaces its own inline error (not one global error).
- **Given** an admin lowers `N_HOST_CAP` from 2 to 1, **when** a user who already hosts 2 sessions attempts to create a 3rd, **then** the create is blocked under the new cap, while their existing 2 sessions remain untouched.

### 3.3 Session Feed & Discovery

**Feature summary:** The main loop — browse, filter, and join.

**Feed Behavior:**

- Displays only `Upcoming` sessions, paginated, sorted soonest-first. **`Full` sessions are excluded from the feed** — there is no waitlist feature in v1 (§1.5), so a session with no remaining spots offers nothing useful to a browsing user and is simply left out of feed queries. The exception is a session a user already has open in their feed before it fills up: that card may continue to show, updated live to a `Full` badge with its join action disabled (consistent with the existing Realtime spot-count behavior), rather than being forcibly yanked out mid-session — but any fresh or refreshed feed query never returns `Full` sessions.
- **Hard scope to enrolled courses — not a default, a restriction.** A user can only ever see sessions for courses they are personally enrolled in (a row exists in their `user_courses`). This is not a removable "default filter" the user can broaden to browse all courses — it is enforced at the query/RLS layer specifically to prevent feed flooding with sessions the user has no stake in. A user who is not enrolled in a given course cannot retrieve that course's sessions through the feed, a direct API query, or a shared link to a session they lack enrollment for.
- `Completed` and `Cancelled` sessions are also excluded from the feed. `Completed` sessions and a `Cancelled` session from a solo-host cancellation (§3.5.5) are retained rows, reachable directly (e.g. from "My Sessions," §3.4) even though they're off the feed. A session that instead dissolved because its members left one by one (§3.5.4) is not retained at all — it's deleted outright and isn't reachable by anyone, including via a direct link.
- Sessions the user hosts or has already joined are left out of the feed too, since there's nothing left to join. They're in "My Sessions" (§3.4).

**Filters:**

| Filter | Options |
|---|---|
| Course | Narrows **within** the user's enrolled courses only — the course filter's option list is sourced from `user_courses`, never the full catalog |
| Date range | Today / This Week / Any |
| Location type | On-campus / Online / Any |
| Gender preference | Auto-applied from the user's own gender profile, manually overridable within what the user is eligible to see (see §3.7 — a "Prefer not to say" user cannot override into seeing gendered sessions) |

There is no "spots available" filter — it would be redundant once `Full` sessions are already excluded from the feed (every session the feed shows has at least one open spot by definition).

**Session Card (feed view):** course, date/time, location, spots remaining, optional note, status badge. The host's name is intentionally left off the card (it's unnecessary at browse time); it's still shown on the session detail page.

**Session Detail Page (`/sessions/[id]`):** full session information (including the host's full name) + join action (§3.4) + (if a member) chat panel + (if the host) host controls (§3.5). A `Full` session is still fully reachable here via a direct link — the detail page shows the session as `Full` alongside all its other details and a disabled join action, rather than hiding or 404ing it.

**Booking Detail Visibility:** A session's booking name and exact room must not be retrievable by anyone who is not currently a member of it, through any path — not the UI, not a direct Supabase query. Someone who leaves loses access again. This is enforced at the database layer with column privileges, not only hidden in the UI (see §5.3). The free-text Location field is not restricted, so a host who types a room number there shows it to everyone who can see the session.

**Gender Visibility Enforcement:** "Women only" sessions must not be retrievable by male accounts, or by "Prefer not to say" accounts, through any path — not the feed UI, not a direct Supabase query, not a Realtime subscription. This is enforced as an RLS policy at the database layer, not only a UI filter (see §3.7, §5.3, §6.1).

**Course Visibility Enforcement:** Analogous to gender visibility — a session for a course the viewing user is not enrolled in must not be retrievable through any path (feed UI, direct query, Realtime, or a direct link to that session's URL). This is enforced as an RLS policy keyed on `user_courses` membership, not only a UI filter (see §5.3).

**Acceptance Criteria:**

- **Given** a male test account, **when** it queries sessions directly against Supabase (bypassing the UI), **then** no `Women only` session rows are returned.
- **Given** a "Prefer not to say" test account, **when** it queries sessions directly against Supabase, **then** no `Women only` or `Men only` session rows are returned.
- **Given** a user not enrolled in CSC207, **when** they query sessions directly against Supabase or navigate directly to a CSC207 session's URL, **then** no CSC207 session data is returned/rendered.
- **Given** the feed is loaded, **when** filters are changed, **then** results update without a full page reload.
- **Given** a session already open in a user's loaded feed reaches 0 remaining spots, **then** its status badge updates to `Full` and its join action is disabled live, without a page refresh.
- **Given** a session that is already `Full`, **when** any user issues a fresh or refreshed feed query (UI or direct API), **then** that session is not among the results.
- **Given** a direct link to a `Full` session's detail page, **when** any eligible user opens it, **then** the page renders normally with full session details, a `Full` status indicator, and a disabled join action — it is not hidden or treated as unreachable.

### 3.4 Joining a Session

**Feature summary:** v2.0 removes request-to-join and host-approval entirely. There is a single flow: eligible users join instantly while capacity remains.

**Flow:**

Clicking "Join" attempts to insert a `session_members` row for the current user. The attempt succeeds only if **all** of the following hold, checked **atomically** in one server-side transaction (see §5.3, §6.2a) so that capacity, eligibility, and duplicate-membership checks cannot be bypassed or raced by concurrent requests:

- The session still has at least one remaining spot (`spots_remaining > 0`).
- The joining user does not already have a membership row for this session (no duplicate joins).
- The joining user is enrolled in the session's course (see COURSE-ENROLLED-ONLY and Course Visibility Enforcement, §3.3 — a user who cannot see a session also cannot join it).
- The joining user's schedule does not overlap the target session's time window (SESSION-OVERLAP, §3.2).
- The joining user is not already at their applicable total-session cap (`N_TOTAL_CAP`, admin-configurable, see SESSION-CAP-ADMIN).
- If the session is `Women only` or `Men only`, the joining user's gender matches exactly (see §3.7 — "Prefer not to say" users fail this check for any gendered session).
- The joining user's account is not currently suspended (`is_suspended = false` or `suspended_until <= NOW()` — see §3.9).

If any check fails, the whole attempt is rejected with a specific, field-attributable error (not a generic failure), and no partial state (e.g. a decremented spot count with no membership row) is ever left behind. On success, the membership row is inserted as `'Accepted'` and `spots_remaining` decrements in the same transaction.

**"My Sessions" View:** A dedicated view listing sessions the user created or joined, split into upcoming and past.

**Acceptance Criteria:**

- **Given** a session with available spots and an eligible, non-suspended joining user, **when** the user joins, **then** `spots_remaining` decrements visibly and the user is added to `session_members` as `'Accepted'`, with no intermediate pending state.
- **Given** two users attempt to fill the last remaining spot in the same session at the same moment, **when** both join requests are processed, **then** exactly one succeeds and the other is rejected with a capacity-reached error — `spots_remaining` never goes negative and the session is never over-filled.
- **Given** a user who is already a member of a session, **when** they attempt to join it again (including via a direct API call), **then** the duplicate join is rejected.
- **Given** a male user attempting to join a `Women only` session via a direct API call, **then** the insert is rejected at the database layer.
- **Given** a "Prefer not to say" user attempting to join a `Women only` or `Men only` session via a direct API call, **then** the insert is rejected at the database layer.
- **Given** a suspended or banned user, **when** they try to join any session through the UI, **then** they are redirected to the Banned page before ever reaching a session (AUTH-9); a direct API join attempt is separately rejected at the database layer as well.
- **Given** a user already at their applicable total-session cap, **when** they attempt to join one more, **then** the join is rejected with a clear limit-reached error.

### 3.5 Session Lifecycle, Host Control & Succession

This is the structural core of the product's trust model in v2.0, replacing the v1.0 threshold/decentralization rule entirely.

#### 3.5.1 Single Persistent Host

A session has **exactly one host at every group size** — there is no member count at which control decentralizes or shifts to a group vote. The host can, at any time while the session is active:

- Edit session details (time, location, booking info, spots, note), subject to the cancellation-protection rule in §3.5.3 for changes that would functionally cancel or materially disrupt the session.
- Remove a member from the session.
- Leave the session themselves, which triggers succession (§3.5.2) rather than ending the session outright.

**Member removal:** When a host removes a member, the action is recorded in the audit log (§3.8.3) with the host, the removed member, the session, and a timestamp, and the removed member is notified by email (§3.10). A removed member retains the ability to report the host for abuse of this power (§3.8), and repeated or clearly retaliatory removals are reviewable the same way as any other reported misconduct.

**Significant edits:** If the host changes a session's date/time, location, or booking details after other members have joined, all joined members are notified by email (§3.10) so no one is silently left with stale information. The UI also surfaces an in-app "updated" indicator on the session.

#### 3.5.2 Host Departure & Succession

When the host leaves a session (voluntarily, or because their account was suspended/banned — see §3.9.2):

- **If at least one other accepted member remains**, host status transfers automatically to the **longest-tenured remaining accepted member** (the member with the earliest `joined_at` timestamp among those still in the session). This is a deterministic, database-enforced rule — there is no group vote and no manual admin intervention required for the ordinary case. The new host is notified by email, and all members are notified that a host transfer occurred.
- **If no other members remain**, the session is deleted automatically (§3.5.4).
- A departed host immediately loses all host privileges for that session; this is enforced at the database layer, not only hidden in the UI, so a direct API call from the former host cannot perform host-only actions after departure.

#### 3.5.3 Protecting Joined Members' Commitments

Joining a session is a commitment other members are relying on, so the host's ability to unilaterally end it is restricted based on whether anyone else has joined:

| Session state | Host may cancel directly? |
|---|---|
| Host is the only accepted member | **Yes.** The host can cancel normally — nothing to protect yet. |
| At least one other accepted member has joined | **No.** The host cannot unilaterally cancel. If the host can no longer attend, they should leave the session, which hands off host status per §3.5.2. There is no other "cancel" action for this case — if the session genuinely can't proceed at all, see §3.5.4. |

This rule is enforced at the database layer (a direct cancellation API call is rejected once accepted members exceed one), not only hidden in the UI.

#### 3.5.4 A Session That Can't Proceed: Members Leave, and It's Deleted

v2.0 briefly introduced a dedicated "mark session as unable to proceed" host action with a required reason and an audit trail. **That action is removed.** There is no special action, no reason field, and no explanation required for a session that genuinely can't happen. Instead, the mechanism is deliberately just the ordinary leave action, used by whoever needs it:

- A member who can't make it anymore simply leaves.
- A host who can't make it anymore leaves too — which, per §3.5.2, hands host status to the next longest-tenured member rather than ending the session. The group can keep dissolving this way, member by member, for as long as anyone wants to try to keep it going.
- **Once the last remaining member leaves (host or not), the session row is deleted automatically — not merely marked `Cancelled` — regardless of how many members it previously had.** This is the only end-state for a session that became unworkable after others had joined: it simply empties out and disappears. No reason is recorded, and there is no distinct audit-log entry for this case (contrast with the solo-host cancellation in §3.5.3, which does retain its row — see §3.5.5).
- This is intentionally simple, and intentionally avoids giving a host a one-click "official-looking" way to unilaterally discard a commitment others made — ending a multi-member session always takes the same path as the host voluntarily stepping away, with the same succession consequences.

#### 3.5.5 Two Ways a Session Ends Early

- **Solo-host cancellation** (§3.5.3, only while the host is the sole accepted member): the session transitions to a terminal `Cancelled` status, and the row is **retained** (not deleted) — it still shows up in the host's own "My Sessions" history, for example.
- **Dissolution via members leaving** (§3.5.4, once at least one other member has joined): the session row is **deleted outright** once it empties out. There's no one left who was relying on it being retrievable, so nothing is kept.

**Session Status Lifecycle:**

| Status | Condition |
|---|---|
| `Upcoming` | Posted, not yet started, spots still available. (Named `Upcoming` rather than `Live` to communicate the session's actual real-world state — it has not started yet.) |
| `Full` | All spots taken, still upcoming (excluded from the feed — see §3.3) |
| `Ongoing` | Current time is between `starts_at` and `ends_at` |
| `Completed` | Current time is past `ends_at` |
| `Cancelled` | Only reachable via a solo-host cancellation (§3.5.3/§3.5.5) — the row is retained. A session that empties out via §3.5.4 never has this status; it's deleted instead. |

`Full`, `Completed`, and `Cancelled` sessions are all automatically excluded from the main feed (§3.3); `Completed` and `Cancelled` rows remain queryable directly even though they're off the feed.

**User Stories:**

- *As a host with no joiners yet, I want full control over my session, so I can fix mistakes or cancel if plans change.*
- *As a joiner who commits to a session, I want certainty that it can't be unilaterally cancelled or rescheduled out from under me once others have joined.*
- *As a host who genuinely can't make a session work, I want a simple way out that doesn't require justifying myself, but that also can't be used to unilaterally discard a commitment others made.*

**Acceptance Criteria:**

- **Given** a session with only the host as a member, **when** the host cancels, **then** the session transitions to `Cancelled` immediately and the row is retained.
- **Given** a session with 2+ accepted members, **when** the host (or any direct API call) attempts to cancel it via the normal cancellation action, **then** the database rejects the mutation.
- **Given** a session with 2+ accepted members, **when** the host leaves, **then** host status transfers to the longest-tenured remaining member automatically, all members are notified, and the departed host can no longer perform host-only actions (verified via a direct API call).
- **Given** a session with 2+ accepted members, **when** every member leaves in sequence (with succession firing each time the departing member is the current host), **then**, the moment the very last member leaves, the session row is deleted from the database entirely — confirmed by querying for it directly and getting nothing back.
- **Given** a session's `ends_at` has passed, **then** its computed status becomes `Completed` and it is removed from the main feed, while remaining queryable in the database.

### 3.6 In-Session Chat

**Feature summary:** A minimal, real-time group chat scoped to a single session's accepted members, intended purely for logistics coordination.

**Functional Requirements:**

| ID | Requirement |
|---|---|
| CHAT-1 | Chat panel renders only for accepted members of the session; non-members do not see the chat panel in the UI. |
| CHAT-2 | Non-member access is also blocked at the data layer: a direct Supabase query for a session's messages by a non-member returns empty, and a direct insert attempt is rejected by RLS. |
| CHAT-3 | Messages display sender's first name, content, and a relative timestamp, ordered chronologically. |
| CHAT-4 | New messages appear via Supabase Realtime subscription — no polling. |
| CHAT-5 | Reopening the session page shows full message history. |
| CHAT-6 | Auto-scroll to the latest message on receipt; users can scroll up through history manually. |
| CHAT-7 | **Post-session grace period.** A session's chat does **not** go read-only the instant `ends_at` passes. Instead, a grace period (default: **3 days** after `ends_at`, admin-configurable alongside the other system settings) keeps the chat open for new messages, so members can exchange contact info, do a quick recap, or tie up loose ends. Only once `NOW() > ends_at + grace_period` does the chat become **read-only**: the message input is disabled, an archive notice is shown, and full history remains readable. This is enforced via an RLS `INSERT` policy that checks `ends_at + grace_period > NOW()` — not merely a disabled UI button. Note the session's own `status` still becomes `Completed` at `ends_at` as normal (§3.5) and the session still leaves the main feed at that point — the grace period affects **only** the chat's write-access window, not the session's lifecycle status. |
| CHAT-8 | While within the grace period, the chat UI displays a subtle indicator (e.g. "This session has ended — chat closes in X days") so members know the write window is temporary, not permanent. |
| CHAT-9 | A suspended or banned user cannot reach chat at all, for any session, for the duration of the suspension/ban — not because of a chat-specific rule, but because AUTH-9 (§3.1) blocks them from every page and API call in the app, and because they are removed from every session they were a member of the moment the suspension/ban takes effect (§3.9.2), so there is no session left for them to have had chat access to in the first place. |
| CHAT-10 | A session's chat history is preserved for as long as its `study_sessions` row is: a `Completed` session or a solo-host `Cancelled` session (§3.5.5) keeps its chat history, subject to the same grace-period write rule. A session that dissolved via members leaving (§3.5.4) is deleted outright, and its chat history is deleted along with it — there's no one left who was a member of it to read it back. |

**Acceptance Criteria:**

- **Given** two accepted members of the same session, **when** one sends a message, **then** the other sees it appear without refreshing.
- **Given** a non-member of a session, **when** they attempt to query or post to that session's messages directly against the API, **then** both actions fail at the RLS layer.
- **Given** a session whose `ends_at` has passed but is still within the grace period, **when** a member sends a message, **then** the insert succeeds and the message appears normally.
- **Given** a session whose grace period has elapsed (`NOW() > ends_at + grace_period`), **when** a member attempts to send a new message, **then** the insert is rejected and the UI shows the message input as disabled with an archive notice; history remains fully visible.
- **Given** a user who is suspended/banned while they were previously an accepted member of a session, **when** they try to open that session afterward, **then** they are redirected to the Banned page (AUTH-9) rather than seeing the chat at all, since their membership was removed when the suspension/ban was applied (§3.9.2).
- **Given** an admin changes the grace-period setting, **then** the new value applies to the `INSERT` policy check on subsequent evaluations (not retroactively re-opening chats already past their original grace window, unless the new value is larger and the session still falls within it).

### 3.7 Trust & Safety — Gender Preference

**Feature summary:** Gender preference is a first-class, database-enforced safety feature — not a cosmetic filter.

**Functional Requirements:**

- Students set their own gender at onboarding: Male / Female / Prefer not to say. Gender is **self-declared**; StudyMeet has no verification mechanism for it in v1, and nothing in the product should imply otherwise.
- **A user's gender is immutable after onboarding.** The user cannot change it from the profile page or through any direct API call; this is enforced at the database layer (the `gender` column is not user-writable), not only by hiding the field in the UI. Rationale: every gender check (visibility, joining, hosting) trusts this value, so letting it change would let a user bypass those checks and would silently invalidate memberships they already hold. The only way to change it is the admin correction in §3.7.1.
- A session's gender preference is one of: **Open to all genders** (renamed from "Mixed" in v1.0, to describe the policy plainly), **Women only**, or **Men only**.
- **A session's gender preference is immutable after creation.** The host cannot edit it, and any attempt to change it (UI or direct API) is rejected by the database. Rationale: changing it after members have joined could make already-joined members ineligible for, and hidden by RLS from, a session they are in.
- **Eligibility rule:** A user who selected "Prefer not to say" can view and join only sessions marked "Open to all genders." They cannot view or join `Women only` or `Men only` sessions. For a gender-specific session, the joining user must have an explicit, matching gender selection (Male for `Men only`, Female for `Women only`) — "Prefer not to say" never satisfies a gendered match.
- This rule is enforced as an RLS policy at the SQL level for **both** visibility (listing/feed/query) and the join action itself — hiding a gendered session in the UI alone is not sufficient, and a direct API join attempt by an ineligible user must also fail.
- This enforcement must hold across **every** access surface: the UI feed, direct REST/API queries, Supabase dashboard queries run against a given user's role, and Realtime subscriptions.
- A full gender-enforcement audit using multiple test accounts (male, female, prefer-not-to-say) is a required pre-launch checklist item (see §6.2).

**Open decision — flagged for a product/engineering decision before implementation, not yet specified:** Whether to add a "Non-binary" gender option to the onboarding enum so the available choices aren't limited to male/female/prefer-not-to-say. If this option is added, its access to `Women only`/`Men only` sessions must be explicitly defined (e.g. whether it behaves like "Prefer not to say" for gendered-session eligibility, or is treated differently) **before** any engineering work on it begins. This PRD intentionally does not resolve that question — it's called out here so it isn't silently decided by whichever behavior is easiest to implement.

**Acceptance Criteria:**

- **Given** a male test account querying `study_sessions` by any method (UI, direct API call, Realtime subscription), **then** no `Women only` session rows are ever returned.
- **Given** a "Prefer not to say" test account querying `study_sessions` by any method, **then** no `Women only` or `Men only` session rows are ever returned.
- **Given** a female test account attempting to join a `Men only` session, **then** the join is rejected at the RLS layer.
- **Given** a "Prefer not to say" test account attempting to join a `Women only` or `Men only` session via a direct API call, **then** the join is rejected at the RLS layer, even though the UI would never present the option.
- **Given** any non-admin user, **when** they try to update their own `gender` (UI or direct API call), **then** the update is rejected at the database layer.

#### 3.7.1 Admin Gender Correction (Support Action)

**Feature summary:** Because users cannot change their own gender (§3.7), a user who selected the wrong value at onboarding asks an admin to correct it. This is a manual support action, not a self-serve feature.

**Functional Requirements:**

- **How a request arrives:** v1 has no in-app request form. The user contacts the admin outside the app (e.g. by email). The admin acts only on a request sent **from the account's own UTM email address**, so a third party cannot change someone else's gender.
- **Where:** a new admin page, `/admin/users`, where an admin looks up a user by UTM email, sees their current gender, and sets a new value with a **required reason** (free text, e.g. "User request, email 2026-12-20: picked wrong option at onboarding").
- **Single gate:** the change goes through one `SECURITY DEFINER` RPC, `admin_set_user_gender(user_id, new_gender, reason)`. It verifies the caller is an admin (`is_admin = true`) at the database layer; any other caller is rejected. The `gender` column stays non-writable for ordinary users.
- **Effect on sessions:** in the same transaction, the user is removed from every **active or upcoming** session whose gender preference they no longer satisfy under the §3.7 eligibility rule (e.g. a user corrected from Female to Male is removed from their `Women only` sessions). Each removal goes through the normal leave path, so host succession (§3.5.2) and dissolution of an emptied session (§3.5.4) apply exactly as if the user had left. Completed sessions are not changed.
- **Audit:** every correction writes an `audit_log` row with the admin, the target user, old and new gender, the reason, and the list of sessions the user was removed from (§3.8.3).
- **Notification:** the user is emailed that their gender was updated, including any sessions they were removed from (§3.10). Other members of affected sessions receive only the normal host-transfer or closure emails, with no mention of the reason, so the correction is not revealed to them.
- A no-op change (new value equals current value) is rejected, so it can't create empty audit entries.

**Acceptance Criteria:**

- **Given** a non-admin account calling `admin_set_user_gender` directly, **then** the call is rejected and nothing changes.
- **Given** an admin corrects a user from Female to Male while that user is a member of a `Women only` session and an `Open to all genders` session, **then** the user is removed from the `Women only` session only, and stays in the other one.
- **Given** that user was the host of the `Women only` session and other members remain, **then** host status transfers to the longest-tenured remaining member (§3.5.2); if no members remain, the session is dissolved (§3.5.4).
- **Given** any successful correction, **then** an `audit_log` row with old/new gender and the reason exists, and an outbox notification row exists for the user.

### 3.8 Trust & Safety — Reporting & Moderation Review

**Feature summary:** Reporting is the primary way misconduct and host abuse surface. In v2.0, a raw report (or even a raw count of reports) is never, by itself, proof of a violation — every report is reviewed before any enforcement action is taken (§3.9). There are no ratings, public scores, or rankings of any kind.

**Report Categories:**

- **No-show** — a member confirmed attendance and did not show up without cancelling.
- **Inappropriate behavior** — something said in session chat or done during the session that violated community standards.
- **Host abuse** — misuse of host authority: improper or retaliatory member removal, or abusive edits.

**Flow:**

1. A "Report" action is accessible from a session member's (including the host's) name, in the chat, the session member list, or the audit-visible host actions.
2. A report modal presents a category selector and an optional description field (max ~300 characters).
3. On submit, a row is inserted into `reports` with: reporter reference, reported-user reference, session reference, category, and status = `pending`.
4. Reports enter a human **review queue** at a simple, password-protected `/admin/reports` page. **No raw report count ever triggers enforcement automatically** — a report must be reviewed and explicitly marked `Verified` by an admin before it can lead to a warning or suspension.
5. An admin marks each report `Verified` or `Dismissed`, optionally with an internal note explaining the decision (for later audit, not shown to the reported user).
6. On `Verified`: the report's status updates, the decision (and the reviewing admin, and timestamp) is recorded in the audit log (§3.8.3), and the enforcement rules in §3.9 are evaluated.
7. **False-report tracking:** if a reporter accumulates a high ratio of dismissed-to-total reports, their account is flagged for admin review (flag only — this never triggers automatic enforcement against the reporter).
8. Where appropriate, the reporter and/or the reported user are informed of the outcome in-app (e.g. "your report was reviewed and resulted in action" / "your report was reviewed and dismissed"), without disclosing internal review notes or the identity of other reporters.

**3.8.3 Auditability**

All moderation and host actions that materially affect a user or a session are recorded for later investigation — not just enforcement outcomes:

- Report submissions and their review outcome (verified/dismissed, reviewing admin, timestamp, internal note).
- Member removals by a host (§3.5.1).
- Host transfers (§3.5.2), including ones triggered by a suspension/ban rather than a voluntary departure.
- Warnings, suspensions, and permanent bans issued, including severity, duration (if any), and the triggering report(s) (§3.9).
- The session removals a suspension/ban cascades into (§3.9.2) — which sessions the user was removed from, and which of those triggered a host transfer or were deleted as a result.
- Appeal submissions and their resolution (§3.9.5).
- Admin gender corrections (§3.7.1): admin, target user, old and new gender, reason, and the sessions the user was removed from as a result.

A session dissolving because its members simply left (§3.5.4) is, by design, **not** an audited event — there's no reason or decision to record, since it's the ordinary leave action working as intended.

This audit trail is internal-only (admin-visible), never exposed publicly or to other students (consistent with SEC-7).

**Explicit Non-Goals for Reporting (v1):**

- No automated/AI detection or enforcement — every enforcement action traces back to a human-reviewed, `Verified` report or an admin's direct judgment on a severe incident.
- No public-facing reputation scores or badges.
- No admin analytics dashboard beyond the review queue and audit log itself.

**Acceptance Criteria:**

- **Given** any accepted member of a session, **when** they submit a report against another member (including the host), **then** a `pending` row is created in `reports` and appears in the admin review queue.
- **Given** a `pending` report, **then** no enforcement action occurs until an admin explicitly marks it `Verified` or `Dismissed` — an unreviewed report, however many duplicates exist, never triggers a warning or suspension on its own.
- **Given** an admin marks a report `Verified`, **then** the decision is recorded in the audit log and the enforcement evaluation in §3.9 runs.
- **Given** a user with a high dismissed-report ratio as a reporter, **then** their account is flagged for admin review (flag only — no automatic action against the reporter).

### 3.9 Violation Enforcement — Warnings & Suspensions

**Feature summary:** This section replaces the v1.0 "restricted user" state and its member join-poll mechanism entirely. There is no reduced-capability mode and no group voting on admission. A suspension or ban is a **full account-level lockout** — closer to an account ban than a feature restriction. Enforcement is progressive — a warning for a first verified violation, a temporary suspension for repeated or more serious ones — with **immediate suspension available for a single severe violation**, **permanent bans reserved for the most severe, proven violations**, and a clear appeal path throughout.

**3.9.1 Progressive Enforcement Policy**

| Situation | Outcome |
|---|---|
| A report is reviewed and `Verified` as a first, non-severe violation | A **warning** is issued: recorded against the user, with the reviewing admin's notes, but no functional restriction is applied — the account is not locked out. |
| A user accumulates further `Verified` violations after a warning | A **temporary suspension** is issued. Duration is admin-configurable (`app_settings.suspension_duration_days_default`); repeated violations may result in a longer suspension at the reviewing admin's discretion, always recorded with its specific duration and reasoning. |
| A single incident is reviewed and judged **severe** (e.g. harassment, safety threat, or anything an admin determines warrants it) | **Immediate temporary suspension**, skipping the warning step, regardless of the user's prior history. |
| A single incident is reviewed and the admin judges it **proven and severe enough to warrant permanent removal** (e.g. proven sexual harassment) | **Permanent ban.** This is a distinct, explicit admin decision — not an automatic escalation from repeated temporary suspensions — reserved for the clearest and most serious cases. |

A temporary suspension always has a defined `suspended_until` timestamp set at the time it's issued. A permanent ban has no end date (`suspended_until = NULL`) and does not auto-expire; it is lifted only through a granted appeal (§3.9.5) or direct admin action.

**3.9.2 What a Suspension or Ban Prevents — Full Account Lockout**

To keep this unambiguous and consistent everywhere it's referenced in this PRD, a suspended or banned account (`is_suspended = true`, whether temporary with an active `suspended_until` or permanent) is locked out of **the entire application**, not just specific actions:

- Every page load and every API/mutation call is blocked (AUTH-9, §3.1) — not only create/join/chat. There is no page a suspended or banned user can still browse normally.
- The only thing such a user can reach is a dedicated **Banned page** (or, for an API call, an equivalent error response). It also contains the feedback form (§3.11), the one thing besides an appeal they can still send. The page states:
  - That the account is suspended until a specific date, or permanently banned (whichever applies).
  - A button to submit an appeal — shown only if the user doesn't already have a pending appeal for the current suspension/ban (otherwise it shows an "appeal under review" state instead, per §3.9.5).
- **The moment a suspension or ban is applied, the user is immediately removed from every session they are currently an accepted member of — including any session(s) they host.** This happens as part of the same action that applies the suspension/ban (see §5.3's `apply_suspension` RPC), not as a separate manual step:
  - For a session they **host**, their removal is handled exactly like a voluntary host departure (§3.5.2): host status transfers to the next longest-tenured member if any remain, or the session is deleted if they were the only member.
  - For a session where they're a **regular member**, their membership row is removed and the freed spot becomes available again.
- This is a deliberate change from a lighter-touch "reduced capability" model: a suspended or banned user has no continued presence on StudyMeet at all while the suspension/ban is active, rather than a quietly-limited one.

This is enforced identically at both layers: the application-routing layer (so the UI never renders anything but the Banned page) and the database layer (so a direct API call can't bypass it either) — see §5.3.

**3.9.3 Suspension/Ban Notice**

When a suspension or ban is issued, the user is notified by email (§3.10) with the duration (or, for a permanent ban, that it has no end date), the general category of violation (not full report details or reporter identity — consistent with SEC-7), and how to appeal. The same information is shown on the Banned page itself, since that email may not be seen before the user's next attempt to use the app.

**3.9.4 Visibility**

Suspension/ban status is not surfaced to other students at all — it is purely a backend gate on access, visible only to the affected user themselves (via the Banned page) and to admins. There is no public or host-facing reputation signal, and since a suspended/banned user is removed from their sessions immediately (§3.9.2), there's no "flag" to show other members in the first place — the person simply isn't there anymore.

**3.9.5 Appeal Process**

- A suspended or banned user can submit a single appeal per suspension/ban — the appeal form lives **on the Banned page itself**, since that's the only page such a user can reach: a short explanation (max ~300 characters, mirroring the report description length).
- The appeal is inserted into an appeals queue reviewable from the same admin area as `/admin/reports` (e.g. `/admin/appeals`), showing the appellant, the report(s)/incident that triggered the suspension or ban, and their appeal text.
- Only one open (pending) appeal is allowed at a time for a given suspension/ban. If an appeal is **denied**, the user may submit a new appeal after a cooldown period (admin-configurable, default 14 days) — this applies uniformly whether the suspension is temporary or permanent, so a permanent ban is not necessarily unappealable forever, but also can't be re-submitted repeatedly back-to-back.
- An admin resolves an appeal as **Granted** or **Denied**:
  - **Granted:** `is_suspended` is cleared (and `suspended_until`, if it was set) immediately, restoring full access to the app; the underlying verified report(s)/warning(s) remain on the user's permanent record for historical/audit purposes but no longer drive an active lockout. Being removed from sessions is **not** automatically undone — the user is simply free to create/join sessions again going forward.
  - **Denied:** the suspension/ban remains in effect (through its original `suspended_until`, or indefinitely for a permanent ban); the next appeal, if any, is subject to the cooldown above.
- The outcome is reflected on the Banned page (while still locked out) or elsewhere in-app (once lifted), and by email (§3.10); an email is never treated as proof the user actually read or acknowledged it.

**Acceptance Criteria:**

- **Given** a first `Verified` violation for a user with no prior enforcement history, **when** the admin reviews it as non-severe, **then** a warning is recorded and the account is not locked out.
- **Given** a user with a prior warning, **when** a further `Verified` violation is recorded, **then** a temporary suspension is issued with a defined `suspended_until`, and the user is immediately locked out of the app and removed from all current sessions.
- **Given** a single incident an admin judges severe, **when** it is reviewed, **then** the user is suspended immediately, regardless of whether they had any prior warnings.
- **Given** a single incident an admin judges to be proven and severe enough to warrant it (e.g. proven sexual harassment), **when** it is reviewed, **then** the admin can issue a permanent ban (`suspended_until = NULL`) rather than a temporary suspension.
- **Given** a suspended or banned user, **when** they attempt to load any route or call any API endpoint, **then** they are served the Banned page/response every time, with no exceptions (not limited to create/join/chat).
- **Given** a user who hosts a session with other accepted members, **when** they are suspended/banned, **then** host status transfers immediately to the next longest-tenured member, exactly as it would for a voluntary departure.
- **Given** a user who is the sole member of a session they host, **when** they are suspended/banned, **then** that session is deleted immediately, exactly as it would be if they'd simply left as the last member.
- **Given** a user who is a regular (non-host) member of one or more sessions, **when** they are suspended/banned, **then** they are removed from each of those sessions and the freed spot(s) become available to others.
- **Given** a suspended or banned user, **when** they open the Banned page, **then** they see their reinstatement date (or permanent-ban status) and an appeal button, unless they already have a pending appeal, in which case they see an "appeal under review" state instead.
- **Given** a suspended or banned user, **when** they submit an appeal, **then** it appears in the admin appeals queue with the triggering report(s)/incident attached for context.
- **Given** an admin grants an appeal, **then** `is_suspended` (and `suspended_until`, if applicable) clear immediately and the user regains full access to the app.
- **Given** an admin denies an appeal, **then** the suspension/ban remains unchanged, and the user cannot submit another appeal until the configured cooldown has passed.
- **Given** a suspended/banned user who already has a pending appeal, **when** they attempt to submit a second appeal before it's resolved, **then** the submission is blocked.

### 3.10 Email Notifications

**Feature summary:** New in v2.0. StudyMeet uses the email address collected at signup (§3.1, AUTH-5) to notify users of events they'd otherwise only learn about by having the app open. This is the single place in the PRD defining which events send an email — no other section should introduce a new notification event without updating this list.

**Notification Events (exhaustive for v1):**

| Event | Recipient(s) |
|---|---|
| A joined session's significant details change (time, location, booking info, spots) | All accepted members except the host who made the change |
| Host departs and a new host is assigned | All remaining accepted members, including the new host |
| A member is removed from a session | The removed member |
| A session is cancelled before anyone else joined, is closed via the "unable to proceed" recovery path, or auto-closes because all members left | All accepted members at the time of closure (for a pre-join cancellation, that's just the host) |
| A warning is issued | The warned user |
| A suspension is issued | The suspended user |
| A suspension appeal is resolved (granted or denied) | The appellant |
| An admin corrects a user's gender (§3.7.1) | The affected user (the email lists any sessions they were removed from) |

Notifications do **not** cover routine activity (someone joining or leaving, new chat messages, etc.) — those stay in-app only, consistent with the "zero noise" principle (§1.3) and the explicit non-goal on push notifications (§1.5).

**Delivery Guarantees:**

- The underlying database change (the edit, the host transfer, the closure, the warning/suspension, the appeal resolution) is always committed **first**. The email is sent only after that change has succeeded — a failed or slow email provider must never block, delay, or roll back a successful state change.
- Email sends are handled through an outbox: the same transaction that makes the state change also records an outbound-notification row (event type, recipient, session/user reference, status = `pending`); a separate delivery process picks up pending rows and sends them, marking each `sent` or `failed` with a retry count. This decouples the database's correctness from the email provider's availability (see §5.3, §5.5).
- Failed sends are retried with backoff; the system avoids sending duplicate notifications for the same event where practical (e.g. an idempotency key per outbox row).
- An email being sent (or even opened) is never treated as proof that the user read or acted on it — no part of the product logic depends on that assumption.

**Acceptance Criteria:**

- **Given** a host edits a session's time after another member has joined, **then** the database update succeeds immediately regardless of email-provider availability, and an outbox row is created for every other accepted member.
- **Given** the email provider is temporarily unavailable, **when** a notification event fires, **then** the triggering database change is unaffected and the notification is retried later rather than lost.
- **Given** a notification event fires twice in rapid succession for the same underlying change (e.g. a retried request), **then** the recipient does not receive duplicate emails for the same event where an idempotency key is available.

### 3.11 Feedback

**Feature summary:** New in v2.6. Any student who has finished onboarding can send a message to the team from `/feedback`, opened with "Send feedback" in the account menu. It covers bugs, ideas and another student's behaviour. It does not replace reporting (§3.8): a report names a member of a shared session and goes through the review workflow, while feedback is only a message for the team to read.

| ID | Requirement |
|---|---|
| FEEDBACK-1 | A message has a type (something isn't working / someone's behaviour / something else) and a text of 1–2000 characters that isn't blank. |
| FEEDBACK-2 | The database records who sent it and when. The client cannot set either. No name, email, gender or courses are copied into the message row. |
| FEEDBACK-3 | Students can only add feedback. They cannot read, edit or delete any, including their own. |
| FEEDBACK-4 | A student can send one message a minute, enforced by the database, including when two requests arrive at the same moment. |
| FEEDBACK-5 | Suspended and banned users can still send feedback, from the Banned page. |
| FEEDBACK-6 | When a student deletes their account, their feedback stays, without a link to them. |
| FEEDBACK-7 | The sign-in and error pages link to a form outside the app, for when the app itself is what's broken. |

**Acceptance Criteria:**

- **Given** a student sends a message less than a minute after their last one, **then** it is not saved, they are told to wait, and what they wrote stays in the form.
- **Given** sending fails for any reason, **then** what they wrote stays in the form.
- **Given** a direct API call that sets the sender or the time, or that reads feedback, **then** it is rejected.

---

## 4. UX & User Flows

### 4.1 Primary Navigation Map

```
Sign-in (emailed code)
  └─> Onboarding (first login only: name, gender, courses — select from catalog)
        └─> Feed ( / )  [scoped to enrolled courses only]
              ├─> Filter bar (course — within enrolled only, date range, location type, spots, gender)
              ├─> Session Card → Session Detail ( /sessions/[id] )
              │      ├─> Join (instant, atomic eligibility + capacity check — see §3.4)
              │      ├─> Host control panel (conditionally rendered, host only — persists at any group size)
              │      │      ├─> Edit session details
              │      │      ├─> Remove a member
              │      │      ├─> Leave (triggers succession, §3.5.2)
              │      │      ├─> Cancel (host-only member, §3.5.3)
              │      │      └─> Mark as unable to proceed (recovery path, §3.5.4)
              │      ├─> Chat panel (members only; writable through ends_at + grace period; suspended members read-only)
              │      └─> Report action (members only, targets another member or the host)
              ├─> Create Session ( /sessions/new — course picker limited to enrolled courses; UTM booking fields )
              ├─> My Sessions (created + joined, upcoming + past)
              ├─> Profile (edit display name, enrolled courses, view suspension status + submit appeal)
              └─> Send feedback ( /feedback, in the account menu )
Admin (separate, password-protected)
  ├─> /admin/reports (pending queue → Verify / Dismiss)
  ├─> /admin/appeals (pending appeals → Grant / Deny)
  ├─> /admin/users (look up a user by UTM email → correct gender on request, §3.7.1)
  ├─> /admin/audit-log (read-only record of host actions, moderation actions, host transfers)
  └─> /admin/settings (N_HOST_CAP, N_TOTAL_CAP, chat grace period, default suspension duration)
```

### 4.2 Key User Flow — Create → Join → Chat → Complete

1. User signs in, completes onboarding if first time.
2. User navigates to `/sessions/new`, fills the creation form, submits.
3. System validates (future time, no overlap, under session caps, not suspended) and creates the session; host is auto-added as `'Accepted'`.
4. User is redirected to `/sessions/[id]`.
5. A second student — who must be enrolled in the session's course and gender-eligible to see it at all — finds the session via the feed, opens the detail page, and joins instantly (subject to the atomic checks in §3.4).
6. Because a second member has now joined, the host can no longer unilaterally cancel the session (§3.5.3) — they'd need to leave (triggering succession) or use the recovery path if it's genuinely unworkable.
7. Members coordinate via the in-session chat panel.
8. When `ends_at` passes, status becomes `Completed` and the session leaves the main feed; the chat, however, remains writable for the post-session grace period (default 3 days) before becoming read-only.

### 4.3 Key User Flow — Host Leaves Mid-Session

1. A session has a host and 2 other accepted members.
2. The host decides they can no longer attend and clicks Leave.
3. The system transfers host status to the longest-tenured remaining member (§3.5.2), logs the transfer, and emails all remaining members (including the new host) that the handoff occurred.
4. The former host immediately loses host-only UI and API access for that session.
5. If instead the host had been the only remaining member, leaving would have closed the session automatically rather than transferring anything.

### 4.4 Key User Flow — Session Genuinely Can't Proceed

1. A host realizes the booked room fell through and the group can't realistically meet (or relocate) in time.
2. The host opens "Mark session as unable to proceed," enters a brief reason, and confirms.
3. The system closes the session (`Cancelled`), notifies every member by email with the reason, and logs the action (who, when, why) to the audit trail.
4. Any member who feels this was used to improperly dodge a commitment can report the host; the audit entry is available to whoever reviews that report.

### 4.5 Key User Flow — Report → Review → Enforcement → Appeal

1. A member reports another member (or the host) for no-show, inappropriate behavior, or host abuse, with an optional description.
2. The report lands in `pending` status in the admin review queue — it has no effect on its own.
3. An admin reviews it and marks it `Verified` or `Dismissed`, with an internal note.
4. If `Verified` and it's a first, non-severe violation, a warning is recorded. If it's a repeat violation or judged severe, a suspension is issued with a defined end date; the affected user is emailed either way.
5. A suspended user opens their profile, sees their suspension status and `suspended_until`, and submits a single appeal (short explanation) — only one open appeal allowed per suspension.
6. The appeal enters the admin appeals queue alongside the triggering report(s).
7. An admin grants (clears the suspension immediately) or denies (suspension stands through its original end date) the appeal; the user is notified in-app and by email.

### 4.6 Key UI States (required for every async surface)

| State | Requirement |
|---|---|
| **Loading** | Skeleton or spinner on feed, session detail, and chat — no action ever appears frozen. |
| **Empty** | Explicit empty states for: no sessions found (feed/filters), no messages yet (chat), no enrolled courses set (onboarding/profile), empty "My Sessions." |
| **Error** | Explicit error states for: failed feed load, network error on join/send, form submission failure — each with a retry path where applicable. |
| **Success / Feedback** | Toast notifications for: joined a session, session cancelled, report submitted, message-send failure, host transfer occurred. |
| **Confirmation** | Required confirm dialogs for all destructive actions: cancel session, leave session, remove a joiner, mark as unable to proceed. |
| **Optimistic UI** | Applied to joining a session and sending a chat message, with rollback on failure (including a capacity-race rollback if a concurrent join beat the user to the last spot). |
| **404 / Unauthorized** | A dedicated 404 page, and a dedicated unauthorized page for accessing a session the user is not a member of or not enrolled/gender-eligible for. |
| **Suspended** | A persistent, non-dismissible-but-not-blocking indicator shown to a suspended user wherever they'd otherwise see Create/Join/Send-message actions, explaining the restriction and linking to the appeal flow (§3.9.5). |

---

## 5. Technical Architecture & Data Model

### 5.1 Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js (App Router) + TypeScript + Tailwind CSS |
| Backend, Auth, Realtime | Supabase (PostgreSQL, Auth, Row-Level Security, Realtime) |
| Hosting / CI-CD | Vercel (auto-deploy on push to `main`) |
| Email delivery | A transactional email provider (e.g. Resend/Postmark — final choice TBD by engineering), invoked by a small worker (Supabase Edge Function or Vercel Cron/Function) that drains the `outbound_notifications` outbox table (§3.10, §5.3) |

### 5.2 Data Model

| Entity | Purpose | Key Fields (non-exhaustive) |
|---|---|---|
| **users** | UTM identity + profile | `id`, UTM email (also used as notification email), first name, last name, gender, `is_suspended`, `suspended_until` |
| **courses** | Official, admin-maintained course catalog (real UTM course data) — the source list the course comboboxes read from | `id`, course code, course title |
| **user_courses** | Join table — a user's enrolled courses, drawn only from `courses` | `user_id`, `course_id` (FK to `courses`; max 6 rows per user, enforced by trigger) |
| **study_sessions** (a.k.a. `sessions`) | Core session object | `id`, required nonblank `title`, `host_id`, `course_id` (FK to `courses`), `starts_at`, `ends_at`, location, `utm_booking_included` (boolean), `booking_name`, `booking_room`, `booking_building`, `spots_total`, `spots_remaining`, gender preference (`open_to_all` / `women_only` / `men_only`), optional note, `status` enum, `closure_reason` (nullable free text, populated only for recovery-path closures) |
| **session_members** | Links a user to a session | `session_id`, `user_id`, status (`'Accepted'` — no `Pending` state in v2.0), `joined_at` (also used to determine host-succession order) |
| **messages** | Chat scoped to a session | `id`, `session_id`, `sender_id`, content, timestamp |
| **reports** | Moderation records | `id`, reporter ref, reported-user ref, `session_id`, category (`no_show` / `inappropriate_behavior` / `host_abuse`), status (`pending` / `verified` / `dismissed`), reviewing admin ref, internal note, reviewed-at |
| **warnings** | A recorded warning issued to a user | `id`, `user_id`, issuing admin ref, related `report_id` (nullable — an admin may issue one off a direct incident review), reason, created_at |
| **suspensions** | A recorded suspension issued to a user | `id`, `user_id`, issuing admin ref, related `report_id`(s), severity (`standard` / `severe`), reason, `starts_at`, `ends_at`, status (`active` / `expired` / `overturned`) |
| **suspension_appeals** | Appeal records against a suspension | `id`, `user_id`, `suspension_id`, appeal text, status (`pending` / `granted` / `denied`), resolved-by, resolved-at |
| **audit_log** | Append-only record of host and moderation actions (§3.8.3) | `id`, actor ref (nullable for system-triggered actions like auto-closure), action_type, `session_id` (nullable), target_user ref (nullable), details (JSON), created_at |
| **outbound_notifications** | Email outbox (§3.10, §5.3) | `id`, event_type, recipient_user ref, `session_id` (nullable), idempotency_key, status (`pending` / `sent` / `failed`), attempt_count, created_at |
| **feedback** | Messages from students to the team (§3.11) | `id`, `user_id` (null once the account is deleted), type (`bug` / `behaviour` / `other`), message, created_at |
| **app_settings** | Admin-configurable system values | `n_host_cap`, `n_total_cap`, `n_session_length_cap` (positive integer hours; default 5), `n_session_booking_window_months` (positive integer calendar months; default 3), `n_session_total_stops_cap` (maximum total spots per session; the column name's "stops" is a known typo for "spots"), `chat_grace_period_days` (default 3), `suspension_duration_days_default` |

**`status` enum (study_sessions):** `upcoming`, `full`, `ongoing`, `completed`, `cancelled`

**Removed in v2.0 relative to v1.0:** `verified_report_count` and `restricted_until` on `users` (replaced by `is_suspended`/`suspended_until` plus the `warnings`/`suspensions` tables, which keep full history rather than a single counter); the `appeals` table (renamed/re-scoped to `suspension_appeals`); the `join_polls` and `join_poll_votes` tables (the member-poll mechanism is removed entirely, §3.9); `n_host_cap_restricted`, `n_total_cap_restricted`, and `restriction_threshold` on `app_settings` (no separate restricted-user caps exist in v2.0 — a suspended user is blocked from creating/joining outright rather than operating under lower caps).

### 5.3 Database-Level Enforcement (Triggers, Functions, RLS)

All core business rules are enforced at the PostgreSQL layer, not merely in application/UI logic, so that direct API manipulation cannot bypass them. Several mechanisms are implemented as `SECURITY DEFINER` RPC functions rather than plain inserts specifically to make multi-step checks (capacity, eligibility, succession) atomic under concurrent load (see §6.2a).

| Mechanism | Name (indicative) | Purpose |
|---|---|---|
| `BEFORE INSERT OR UPDATE OF starts_at` trigger on `study_sessions` | `enforce_session_booking_window` | Rejects a start time later than `NOW()` plus `app_settings.n_session_booking_window_months`, returning a specific error. |
| Restrictive RLS `WITH CHECK` policies on `study_sessions` | `sessions_booking_window_insert_policy`, `sessions_booking_window_update_policy` | Independently enforce the configured calendar-month booking window for authenticated inserts and updates; the update policy allows an out-of-window existing row to be corrected. |
| `BEFORE INSERT OR UPDATE OF starts_at, ends_at` trigger on `study_sessions` | `enforce_session_length_cap` | Rejects any session whose elapsed duration exceeds `app_settings.n_session_length_cap` hours, returning a specific error. |
| Restrictive RLS `WITH CHECK` policies on `study_sessions` | `sessions_length_cap_insert_policy`, `sessions_length_cap_update_policy` | Independently enforce the configured elapsed-time limit for authenticated inserts and updates; the update policy allows an over-cap existing row to be corrected. |
| `BEFORE INSERT OR UPDATE OF title` trigger on `study_sessions` | `check_session_title_required` | Rejects null, empty, or whitespace-only titles with a specific error; `NOT NULL` and a `CHECK` constraint provide database-level integrity as well. |
| `AFTER INSERT` trigger on `study_sessions` | `auto_add_host_to_members` | Inserts the host as an `'Accepted'` row in `session_members` immediately after session creation. |
| `BEFORE INSERT` trigger on `study_sessions` | `check_course_enrollment` | Rejects session creation if `course_id` is not among the host's `user_courses` rows. |
| `BEFORE INSERT OR UPDATE` trigger on `study_sessions` | `check_booking_fields_required` | Rejects insert/update if `utm_booking_included = true` and any of `booking_name`, `booking_room`, `booking_building` is null/empty. |
| `BEFORE INSERT` trigger on `study_sessions` and `session_members` | `check_not_suspended` | Rejects the insert if the acting user's `is_suspended = true` and `suspended_until > NOW()`. |
| `SECURITY DEFINER` RPC | `join_session(session_id)` | The single entry point for joining, replacing a plain client insert. Takes a row lock on the target session (`SELECT ... FOR UPDATE`) and, within one transaction, validates capacity, duplicate membership, course enrollment, schedule overlap, total-session cap, gender eligibility (including the "Prefer not to say" rule, §3.7), and suspension status — then inserts the membership and decrements `spots_remaining` together, or raises a specific error and changes nothing. Row-locking the session prevents the capacity race described in §3.4/§6.2a. |
| `BEFORE INSERT OR UPDATE OF starts_at` trigger | `check_session_starts_in_future` | Rejects any session creation or edit where `starts_at <= NOW()`. |
| Scheduled function (pg_cron, every 15 minutes) | `expire_sessions()` | Moves sessions to `ongoing` once `starts_at` passes and to `completed` once `ends_at` passes, so finished sessions stop counting toward the caps and overlap checks. `status` may lag the clock by up to one run; checks that must be exact compare `starts_at`/`ends_at` with `NOW()`. Not callable by app users. |
| RPC (runs as the caller) | `get_session_host_name(session_id)` | Returns only the host's full name, for the session page. RLS on `study_sessions` applies, so a caller who can't see the session gets `NULL`. Reads `users` through `private.user_full_name()`, a `SECURITY DEFINER` helper in a schema the API doesn't expose. |
| RPC (runs as the caller) | `get_session_booking(session_id)` | Returns the booking name and exact room, to members of the session only (§3.3); anyone else gets no rows. Students have no direct read access to those two `study_sessions` columns. RLS on `study_sessions` applies as well. Reads the columns through `private.session_booking()`, a `SECURITY DEFINER` helper that checks membership. |
| `BEFORE INSERT` trigger on `feedback` | `enforce_feedback_cooldown` | Rejects a second message from the same user within a minute (§3.11). Locks the user's row first, so two simultaneous requests can't both pass. |
| Column grant and RLS `INSERT` policy on `feedback` | `insert_feedback_policy` | Students may insert only the type and message, as themselves, and have no read, update or delete access. |
| `BEFORE UPDATE` trigger on `study_sessions` | `enforce_cancellation_protection` | Raises an exception if a direct cancellation is attempted while accepted member count > 1; the only paths to closing such a session are the host leaving (→ succession, or auto-close if no one remains) or the explicit "unable to proceed" recovery RPC, both of which bypass this trigger intentionally and log to `audit_log`. |
| `SECURITY DEFINER` RPC | `admin_set_user_gender(user_id, new_gender, reason)` | The admin gender correction (§3.7.1). Rejects any caller without `is_admin = true` and any no-op change; updates `users.gender`; deletes the user's `session_members` rows for active/upcoming sessions they are no longer gender-eligible for (so `handle_host_departure` runs succession or dissolution as usual); writes one `audit_log` row and enqueues one notification row for the user, all in one transaction. |
| `SECURITY DEFINER` RPC | `close_unworkable_session(session_id, reason)` | The recovery-path action (§3.5.4): validates the caller is the current host, sets `status = 'cancelled'` with `closure_reason`, writes an `audit_log` row, and enqueues notification rows for every current member. |
| `AFTER DELETE` trigger on `session_members` | `handle_host_departure` | When the departing `user_id` is the session's current `host_id`: if other accepted members remain, sets `host_id` to the remaining member with the earliest `joined_at`, writes an `audit_log` row, and enqueues host-transfer notification rows; if no members remain, sets `status = 'cancelled'` (closure, not row deletion — see §5.2) rather than deleting the row. |
| `BEFORE INSERT` trigger on `user_courses` | `check_max_courses_limit` | Blocks a 7th course row for a given user; `course_id` is additionally constrained by a foreign key to the `courses` catalog, so only real, catalog-listed courses can ever be inserted. |
| `AFTER UPDATE` trigger (or application-layer call within the same transaction) on `reports` | `evaluate_enforcement_on_verify` | When a report transitions to `verified`, evaluates the §3.9.1 policy (first violation → warning; repeat → suspension; admin-flagged severe → immediate suspension) and writes to `warnings`/`suspensions` plus `audit_log` and `outbound_notifications` accordingly. |
| `AFTER INSERT` trigger on `warnings`, `suspensions`, `suspension_appeals` (resolution), `study_sessions` (significant edit/closure), `session_members` (host transfer / removal) | various `enqueue_*_notification` | Each writes a row to `outbound_notifications` within the same transaction as the underlying change, implementing the outbox pattern described in §3.10 — the DB change and the notification record commit together; the actual email send happens asynchronously afterward and can be retried without affecting the already-committed state. |
| RLS `WITH CHECK` on `study_sessions` insert | — | Caps hosted sessions at `app_settings.n_host_cap` active/upcoming per `host_id = auth.uid()`. |
| RLS `SELECT` policy on `study_sessions` | — | Filters `Women only` / `Men only` sessions out of query results for non-matching users (including "Prefer not to say" users, for both gendered types), **and** filters out any session whose `course_id` is not in the querying user's `user_courses`, at the SQL level. |
| RLS `SELECT`/`INSERT` policy on `messages` | — | `SELECT`: only users with an accepted `session_members` row for that session. `INSERT`: additionally requires `ends_at + (app_settings.chat_grace_period_days) > NOW()` **and** the sender is not currently suspended. |
| RLS policy on `audit_log`, `reports`, `warnings`, `suspensions`, `suspension_appeals`, `outbound_notifications` | — | Admin-only read/write except where a row belongs to the requesting user (e.g. a user can read their own `warnings`/`suspensions`/`suspension_appeals` rows, and insert their own `reports`/`suspension_appeals` rows). |
| `SECURITY DEFINER` functions | `join_session`, `close_unworkable_session`, `handle_host_departure`, `evaluate_enforcement_on_verify`, `admin_set_user_gender` | Run with elevated privilege to perform reliable cross-table/cross-session checks and multi-table writes atomically, without hitting RLS recursion or permission gaps, and without trusting any client-supplied role/identity value (§6.1, SEC-4). |

### 5.4 Core API / Mutation Surface

All mutating actions must be validated server-side (not only client-side). Indicative endpoints / operations:

| Operation | Trigger Chain |
|---|---|
| `POST` create session | Auth + suspension check → `check_session_title_required` → host-cap check (`app_settings.n_host_cap`) → `check_course_enrollment` → `check_booking_fields_required` → `check_session_starts_in_future` → insert `study_sessions` → `auto_add_host_to_members` |
| `POST` join session | `join_session(session_id)` RPC — row-locks the session, runs all eligibility/capacity/suspension checks, and inserts the membership + decrements `spots_remaining` atomically, or returns a specific rejection reason |
| `PATCH` edit session | Host-only; if accepted members > 1, triggers `enqueue_edit_notification` for the other members in the same transaction |
| `DELETE`/cancel session | `enforce_cancellation_protection` gate (host-only, only while accepted members = 1); sets `status = 'cancelled'` |
| `POST` mark session unable to proceed | `close_unworkable_session(session_id, reason)` RPC (host-only, any member count) |
| `DELETE` leave session | any member, any time → may fire `handle_host_departure` if the leaving user is the host |
| `POST`/`DELETE` remove member | host-only → writes `audit_log` row, enqueues removal notification for the removed member |
| `POST` send message | RLS `INSERT` policy on `messages` (`ends_at + chat_grace_period_days > NOW()`, member-only, not suspended) |
| `POST` send feedback | insert into `feedback` → `enforce_feedback_cooldown`; allowed while suspended |
| `POST` submit report | insert into `reports`, status `pending` |
| `PATCH` admin verify/dismiss report | admin-only route; on verify, runs `evaluate_enforcement_on_verify` |
| `POST` submit suspension appeal | insert into `suspension_appeals`, status `pending`; blocked if an unresolved appeal already exists for the current suspension |
| `PATCH` admin grant/deny appeal | admin-only route; on grant, clears `is_suspended` and `suspended_until` immediately |
| `PATCH` admin update settings | admin-only route; updates `app_settings` row(s) (`n_host_cap`, `n_total_cap`, `chat_grace_period_days`, `suspension_duration_days_default`) |
| `GET` admin audit log | admin-only route; paginated read of `audit_log` |

### 5.5 Integration Points

- **UTM Room Booking Portal:** Link-out only. StudyMeet displays a direct link to UTM's existing booking page when a host marks a room as already booked. No API integration, no two-way sync, in v1.
- **Supabase Auth (emailed one-time code):** Sole authentication mechanism. No social login (by design — preserves the email-domain gate).
- **Supabase Realtime:** Used for (a) membership-count/capacity changes in the feed and session detail, (b) chat message delivery, and (c) reflecting a host transfer live on an open session-detail page.
- **Transactional email provider:** Invoked only by the `outbound_notifications` worker (§5.1), never directly from a request handler that also makes the underlying database change — this keeps the provider's availability decoupled from the correctness of session/membership/moderation state (§3.10).

---

## 6. Edge Cases, Security & Non-Functional Requirements

### 6.1 Security & Privacy

| ID | Requirement |
|---|---|
| SEC-1 | RLS is enabled on every table; no table is readable or writable by default without an explicit policy. |
| SEC-2 | Gender-based visibility is enforced at the RLS/query layer, not only the UI — verified against direct API queries and Realtime subscriptions, not just the rendered feed, and covers the "Prefer not to say" eligibility rule (§3.7) as well as the simple male/female case. |
| SEC-2b | Course-enrollment-based visibility is enforced at the same RLS/query layer — a session for a course the user is not enrolled in is unreachable via UI, direct API query, Realtime subscription, or a direct link to its detail page. |
| SEC-3 | Message read/write access is restricted to accepted session members only, enforced via RLS — not via client-side conditionals alone; write access additionally respects the post-session grace period (§3.6) and the sender's suspension status, not a hard cutoff at `ends_at` alone. |
| SEC-4 | Every mutation route (join, leave, edit, cancel, mark-unable-to-proceed, remove member, send message, create, submit/resolve a report or appeal) validates authentication and authorization server-side; the client UI must never be the sole gate, and no route trusts a client-supplied role or identity value. |
| SEC-5 | User-supplied free text (session note, optional note, chat messages, booking name/room/building, report description, closure reason, appeal text) is sanitized/escaped on render; HTML or script injection attempts must not execute as markup. |
| SEC-6 | Admin review (`/admin/reports`, `/admin/appeals`, `/admin/users`, `/admin/audit-log`, `/admin/settings`) is password-protected and not reachable by ordinary student accounts. |
| SEC-7 | No public-facing reputation data is ever exposed — all report, warning, suspension, and appeal outcomes/history are internal-only, visible only to admins and (for their own record) the affected user. StudyMeet has no host-facing "reported" flag in v2.0 (removed along with the join-poll mechanism it supported, §3.9.4). |
| SEC-8 | Admin-configurable values in `app_settings` (session caps, chat grace period, default suspension duration) can only be written through the admin-only settings route; no student-facing route can read or infer their exact values beyond the caps' observable enforcement effects. |

### 6.2 Required Security & Adversarial Testing (pre-launch checklist)

- Male and "Prefer not to say" test accounts cannot retrieve `Women only` session data via UI, direct API query, Supabase dashboard query, or Realtime subscription (and the symmetric case for `Men only`).
- A test account not enrolled in a given course cannot retrieve that course's session data via UI, direct API query, Realtime subscription, or a direct link to the session's detail page.
- Non-member account cannot read or write a session's messages.
- A 2nd user (non-host) cannot reach host-only edit/cancel/remove-member/recovery-path routes.
- A former host (who has left and triggered succession) cannot reach host-only routes for that session, even via a direct API call.
- Auth domain edge cases tested and blocked: `@utoronto.ca`, `@gmail.com`, and a spoofed address containing the substring "utoronto."
- No mutation succeeds from an unauthenticated or unauthorized request made directly against the API (bypassing the client).
- HTML/script injection attempts in session note, optional note, chat messages, booking fields, report description, closure reason, and appeal text are escaped, not rendered as markup.
- Cancellation-protection stress test: with 2+ accepted members, a direct API cancellation attempt is rejected regardless of what the UI shows.
- Host-succession test: host leaves a session with 2+ remaining members; host status transfers to the longest-tenured remaining member, confirmed both in the UI and via a direct query; the former host's direct API attempts at host-only actions are rejected.
- Suspended-account test: a suspended test account is confirmed to be rejected (not merely discouraged) from creating a session, joining a session, and sending a chat message — each tested via a direct API call — while still able to read chat history and view sessions it was already a member of.
- Non-admin account cannot reach `/admin/settings`, `/admin/reports`, `/admin/appeals`, or `/admin/audit-log`, and cannot write to `app_settings`, `warnings`, `suspensions`, or `audit_log` directly.
- Chat grace-period boundary test: a message send succeeds immediately before `ends_at + chat_grace_period_days` and is rejected immediately after.
- Notification-failure test: simulate the email provider failing/timing out and confirm the underlying database change (edit, transfer, closure, suspension) still succeeds and commits, with the notification left `pending`/retried rather than the change being rolled back.

### 6.2a Automated Test Requirements

Unlike v1.0, a full manual-only approach is not sufficient for the invariants introduced/changed in v2.0 (§9 of the change instructions). The following are covered by automated integration tests against the database/API layer (not necessarily a full browser E2E suite — see §6.5):

- Concurrent joins racing for the last available spot (exactly one succeeds, `spots_remaining` never goes negative).
- Duplicate-join rejection under concurrent requests.
- Eligibility checks (course enrollment, gender match including "Prefer not to say," suspension gate) under direct API calls.
- Host departure and succession, including the all-members-left closure case.
- Cancellation rejected once accepted members > 1, and the "unable to proceed" recovery path succeeding in that same state.
- Suspension effects (create/join/chat blocked; existing membership and chat read-access preserved) and suspension expiry correctly re-enabling those actions.
- Notification-outbox behavior on a simulated provider failure: the triggering change commits, the outbox row is retried, and no duplicate send occurs on retry.

### 6.3 Core Edge Cases

| Scenario | Expected Behavior |
|---|---|
| All members leave a session | Session is closed (`status = 'cancelled'`) automatically and excluded from the feed; the row is retained, not deleted, regardless of prior member count. |
| Host attempts to cancel directly after a 2nd member has joined | Rejected by `enforce_cancellation_protection`; direct cancellation is only possible while accepted members = 1. The host must leave (→ succession) or use the "unable to proceed" recovery path instead. |
| Host leaves a session with other members still accepted | Host status transfers automatically to the longest-tenured remaining member; no vote, no manual admin step required. |
| Host uses the "unable to proceed" recovery path without a 2nd member yet | Allowed, but functionally equivalent to a normal cancellation in this case since there's no one else to protect; still logged with the reason for consistency. |
| User attempts to create a 3rd hosted session while already hosting 2 | Rejected with a specific, field-attributable error. |
| User attempts to join a session that overlaps an existing commitment | Rejected with a schedule-conflict error identifying the conflict. |
| Two users attempt to join the last open spot simultaneously | `join_session`'s row lock serializes the attempts; exactly one succeeds, the other receives a capacity-reached error. |
| Session passes its `ends_at` but is still within the chat grace period | Chat remains writable (for non-suspended members); a "closes in X days" indicator is shown; session itself still becomes `Completed` and leaves the feed. |
| Session's grace period elapses while a user has the chat open | Input becomes disabled and an archive notice appears; no new messages can be sent; full history remains visible. |
| A 7th course is added to a user's enrolled-courses list | Rejected by `check_max_courses_limit`. |
| A user attempts to select a course they are not enrolled in while creating a session | Rejected — the course picker only offers enrolled courses, and a direct API attempt is rejected by `check_course_enrollment`. |
| A "Prefer not to say" user attempts to join or view a `Women only`/`Men only` session | Rejected at the RLS layer for both listing and joining, regardless of UI state. |
| A suspended user attempts to create, join, or send a chat message | Each is rejected server-side with a suspension-specific error; the user can still view/leave sessions they're already in and read existing chat history. |
| A suspended user's `suspended_until` passes with no new verified reports | On their next attempt, create/join/chat actions succeed normally — no manual admin step is required for an ordinary expiry. |
| An admin lowers a session cap while users already exceed it | Existing sessions/memberships are left untouched; only further creates/joins are blocked until the user's count drops back under the new cap. |
| A suspended user submits a second appeal while one is still pending | Rejected — only one open appeal per suspension is allowed. |
| "UTM booking included" is checked without booking name, room, or building | Submission blocked with field-level errors for each missing field. |
| The email provider is unavailable when a notification should fire | The triggering database change still commits; the notification is queued for retry rather than blocking or rolling back the change. |

### 6.4 Non-Functional Requirements

| Category | Requirement |
|---|---|
| **Performance** | Feed and filter changes must update without a full page reload. Realtime updates (membership changes, chat, host transfers) must propagate without polling. |
| **Reliability** | No unhandled console errors in a production build. Every async action must present a loading state — nothing may appear frozen. |
| **Accessibility** | Full keyboard navigability on the feed and all forms; ARIA labels on all interactive elements. |
| **Responsiveness** | Full functionality at 375px viewport width, no horizontal scroll, on every core flow. |
| **Data Integrity** | All session-lifecycle and participation-limit rules (overlap, caps, future-only start times, atomic join, cancellation protection, host succession) are enforced at the database layer so that no client or direct API call can bypass them, and remain correct under concurrent requests (§6.2a). |
| **Environment Separation** | Distinct development and production Supabase projects; production environment variables are never shared with or derived from dev. |
| **Monitoring** | Supabase logs, Vercel function logs, and the `outbound_notifications` queue (for stuck/failed sends) are monitored during closed beta and the first 48 hours of public launch; uptime monitoring (e.g. UptimeRobot) active at public launch. |

### 6.5 Explicit Exclusions from Non-Functional Scope (v1)

- No formal third-party penetration test or security audit.
- No full browser-based end-to-end test suite (e.g. Playwright/Cypress) in v1 — but the invariants in §6.2a **are** covered by automated integration tests against the database/API layer; this is a change from v1.0, which excluded automated testing entirely.
- No load or stress testing beyond the adversarial RLS/auth checklist above and the concurrency tests in §6.2a.
- No analytics or event-tracking instrumentation.
- No animations beyond functional UI motion (e.g. modal open/close).

---

## 7. Post-Launch Roadmap (Not in v1 Scope)

Upon successful public launch, the defined upgrade path is:

1. Real-time integration with UTM's official room-booking system (replacing the current link-out).
2. Resource/file sharing within sessions.
3. Expansion beyond UTM to additional campuses.
4. Resolving the flagged open decision on a "Non-binary" gender option (§3.7), including its gendered-session eligibility rule.
5. A full browser-based end-to-end automated test suite, building on the integration-level tests introduced in v2.0 (§6.2a).

These are explicitly deferred and are not to be designed or built as part of this PRD's scope. Per §1.5 and the MVP-scope principle in the change instructions, the restricted-user/reduced-capability state, the member join-poll workflow, and request-to-join/host-approval are **not** on this list — they are removed, not deferred, and should not be rebuilt in another form without a fresh product decision.
