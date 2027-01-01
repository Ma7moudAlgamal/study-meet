# StudyMeet — Solo Developer Roadmap

**Document Type:** Engineering Execution Roadmap — Solo Dev Edition
**Source:** StudyMeet PRD v2.3
**Context:** Built by one person, part-time, alongside a full-time course load.
**Stack Assumption:** Next.js (App Router) + TypeScript + Tailwind, Supabase (Postgres/Auth/RLS/Realtime), Vercel — all pre-configured and auto-deploying. No setup/initialization work included.

> ## ⚠️ This roadmap is now subordinate to a fixed ship date
>
> **Updated 2026-12-30. MVP ships Sunday, January 10, 2027** (was January 8).
> Feature freeze Jan 8. Testing with real UTM students Jan 11–30.
>
> The full-scope sequencing below (Phases 1–12, ~190–250 h) is **no longer the
> plan of record**. It is kept as the reference for what the complete product
> is, and for hour estimates. What actually ships on Jan 10 is defined by the
> scope split in §0.1 of this document, and executed via:
>
> - **[TODO.md](TODO.md)** — the ordered MUST-SHIP task list (1–3 h tasks)
> - **[MVP_PLAN.md](MVP_PLAN.md)** — the day-by-day Dec 21 → Jan 10 schedule
>
> Where this document and those two disagree about scope or timing, **those two
> win.** Where they disagree about *what a feature is*, **PRD v2.3 wins.**
>
> Two further standing corrections to the text below: Phase 6 and Phase 8 still
> describe the removed "restricted user", "join poll", and "request-to-join"
> workflows — ignore those references entirely (PRD v2.3 §3.4/§3.5 replaced them
> with instant-join and a single persistent host). Phase 8's 25–35 h estimate is
> inflated for the same reason.

---

## 0.1 MVP Scope Split (as of 2026-12-20)

> **Progress, 2026-12-31:** Phases 1–6 are done, bar the sign-in codes (Q3) and
> the AUTH-9 guard (K1). Live status and the phase → task table are in
> [MVP_PLAN.md §3](MVP_PLAN.md).

Every remaining item is sorted into one of three buckets. Budget:
19 days × 5.5 focused h = 104.5 h gross, 93.5 h net of two buffer days, against
88 h of named MUST-SHIP tasks.

### MUST SHIP by Jan 10

| Ref | Item | Est. | Phase origin |
|---|---|---|---|
| A ✅ | Repo/app unblock: remove the slur committed at `src/app/page.tsx:31`, real metadata, app shell + nav, **sign-out** (does not exist today), error/not-found/loading boundaries | 6 h | new |
| B ✅ | **Session expiry** — `expire_sessions()` migration + schedule + DB tests. No migration ever sets `ongoing`/`completed`, yet the host-cap, total-cap and overlap triggers all filter on `status IN ('upcoming','full','ongoing')`, so past sessions consume cap slots forever | 3 h | **new — gap found 2026-12-20** |
| B/C ✅ | Finish Phase 4: trigger-error → field-level mapping, cap-reached page state, eligible gender options, layout + responsive | 8 h | 4 |
| D/E ✅ | Feed: query, `SessionCard`, empty/loading/error states, 50-row cap | 11.5 h | 5 |
| F ✅ | Course filter only | 2 h | 5 |
| F/G ✅ | Session detail page, access-denied page, 404 | 8 h | 5 |
| H/I | Join via `join_session()` RPC, leave, refetch-on-focus | 10 h | 6 |
| I/J | Solo-host cancel + verify cancellation protection | 3 h | 6 |
| J | My Sessions (flat list) | 2 h | 6 |
| J/K | `/suspended` page + **AUTH-9 suspension guard in `proxy.ts`** | 4 h | 8 |
| G | Feedback page in the app (tester feedback + abuse intake) | 5 h | new |
| K | App-wide mobile/tablet/desktop pass | 4 h | 5/10 |
| Q | Domain, email provider (Resend), sign-in with an emailed code instead of a magic link — added Dec 30 | 6 h | 3/11 |
| L | Production deploy: secret audit, Vercel env, cloud migrations, prod seed | 5 h | 11 |
| M | RLS verified through the real UI with all five test accounts | 6 h | 10 |
| N/O | Feature freeze, core-flow QA, mobile QA, P0 fixes | 10 h | 10 |
| P | Ship: `dev` → `main`, live smoke test, backups confirmed | 3 h | 11 |
| | **Total** (was 88 h before the feedback page grew and Q was added) | **96.5 h** | |

### POST-MVP — Jan 11–30, during the testing window

Host edits session details · host removes a member *(cut #2)* · in-session chat
(Phase 7) · reporting UI, warnings, suspension workflow, appeals (Phase 8) ·
realtime spot counts · email notification worker · date-range / location-type /
spots / gender-override filters *(cut #1)* · My Sessions upcoming-past split
*(cut #3)* · feed pagination beyond 50 rows · admin console (Phase 9) ·
empty-state illustrations, animations, skeletons, profile page · uptime
monitoring.

### LATER — after Jan 30

`/admin/users` + `admin_set_user_gender` RPC and its DB tests (PRD §3.7.1) ·
the full Phase 10 checklist across PRD §3.1–§3.9, §6.2, §6.3 · real UTM
room-booking integration, file sharing, multi-campus (PRD §7).

### Cuts taken up front, 2026-12-20

These were in the first MUST-SHIP draft and were cut before work started, to buy
~7 h of slack. **All three are POST-MVP, not abandoned** — they are items 7, 8
and 6 in the POST-MVP list, and are marked at their task sites in
[TODO.md](TODO.md).

| Cut | What was cut | Kept instead | Saved |
|---|---|---|---|
| #1 | Date-range, location-type, spots and gender-override filters | Course filter only. Gender needs no UI at all — `sessions_select_policy` already hides ineligible sessions at the DB layer | 2 h |
| #2 | Host "remove member" action | Leave + solo-host cancel only | 3 h |
| #3 | My Sessions upcoming/past split | Flat list | 2 h |

### Phase status at a glance

| Phase | Status |
|---|---|
| 1 — UI/Design System | **Done** |
| 2 — DB schema, triggers, RLS, RPCs | **Done** (session-expiry gap closed by B1/B2, Dec 25) |
| 3 — Auth & onboarding | **Done** (AUTH-9 suspension guard and sign-in codes outstanding → MUST-SHIP) |
| 4 — Session creation | **Done** (Dec 26) |
| 5 — Feed & discovery | **Done** (Dec 29), reduced (course filter only, no realtime, 50-row cap) |
| 6 — Joining & lifecycle | **IN PROGRESS — MUST SHIP**, joining done Dec 30, reduced (no host edit, no remove-member) |
| 7 — In-session chat | **POST-MVP** |
| 8 — Trust & safety | **Split:** `/suspended` + AUTH-9 guard MUST SHIP; reporting, warnings, appeals POST-MVP |
| 9 — Admin console | **POST-MVP** (`/admin/users` → LATER) |
| 10 — QA & security pass | **Reduced to MUST SHIP:** Jan 8–9 core-flow + mobile QA; full PRD checklist → LATER |
| 11 — Launch | **MUST SHIP** Jan 10 |
| 12 — Post-launch ops | Starts Jan 11 |

---


## 0. Branching Model (Solo Version)

- **`main`** — production. Only receives merges from `dev` at a checkpoint. Triggers Vercel's auto-deploy.
- **`dev`** — your integration branch. Everything lands here first.
- **`feature/XX`** — one branch per chunk of work, branched from `dev`.
- **Solo workflow per feature:**
  1. Branch `feature/XX` from `dev`.
  2. Build it, test it against that phase's Definition of Done.
  3. Open a PR `feature/XX → dev` anyway, even alone — it gives you a diff to read and a paper trail of what changed and why.
  4. **Self-review the diff before merging**, ideally not the same sitting you wrote it in (sleep on it if the feature touches RLS/triggers — bugs there are the ones that actually bite). For anything touching security rules (RLS policies, triggers enforcing caps/visibility/threshold control), do a deliberate second pass specifically asking "could a direct API call bypass this?"
  5. Merge to `dev`, delete the branch.
  6. Every 2–3 phases (marked below as a **checkpoint**), do a fuller smoke test of `dev` as a whole and merge `dev → main`.

This is referenced below as "**solo workflow**."

---

## Phase 1: UI/UX & Design System
**Estimated time: 12–18 hrs (~1–1.5 weeks)**

> **MVP status: DONE.**

### 1. Overview & Goal
Lock down the look and feel before writing feature code, so you're not making design decisions mid-build. Doesn't need to be a polished design-team deliverable — just enough that you (the only engineer) know what every screen looks like before you code it.

### 2. Key Deliverables
- Design tokens (color, type scale, spacing) — in Figma/Tokens Studio, exported to a format you can paste into `tailwind.config.ts`.
- Rough wireframes (can be low-fidelity) for every route: sign-in, onboarding, feed, session detail (in its different states: host-in-control / decentralized / member / non-member / poll-pending), create session, my sessions, profile, admin pages.
- A short list of reusable components you'll need (button, combobox, stepper, toggle, status badge, session card, modal, toast, skeleton/empty/error states) — doesn't need a full component library doc, just a checklist so you don't forget a state when building.

### 3. Prerequisites & Inputs
- Finalized PRD (done).
- Figma + Tokens Studio set up (already in progress).

### 4. Definition of Done (DoD)
- Every route has at least a rough wireframe, including its conditional states (host controls visible/hidden, member/non-member, etc.).
- Design tokens exported and ready to drop into the codebase.
- You could hand this to "future you" in Phase 4 and not have to stop and think about layout.

### 5. Out of Scope
- No dark mode, no avatar upload (excluded from PRD entirely).
- No pixel-perfect polish — this is a working reference, not a portfolio piece.
- No actual component code yet.

---

## Phase 2: Database Schema, Security & Backend Foundation
**Estimated time: 25–35 hrs (~2–2.5 weeks)**

> **MVP status: DONE.** The one gap found 2026-12-20 (nothing moved a session to
> `ongoing`/`completed`, so past sessions kept using up cap slots) was closed by
> B1/B2: `expire_sessions()` runs every 15 minutes via pg_cron. See §0.1.

### 1. Overview & Goal
This is the highest-risk, least-fun phase, and it's worth front-loading it exactly because you're solo — if a cap check or an RLS policy is wrong, nobody else is going to catch it in review. Build every table, trigger, and RLS policy now so every later feature phase is just "wire UI to an already-working rule," not "invent the rule under deadline pressure."

### 2. Key Deliverables
- All tables: `users`, `courses`, `user_courses`, `study_sessions`, `session_members`, `messages`, `reports`, `appeals`, `join_polls`, `join_poll_votes`, `app_settings`.
- Seed data: real UTM course catalog, default `app_settings` row (including `n_session_booking_window_months = 3`, session caps, grace period, and restriction threshold).
- All triggers: `auto_add_host_to_members`, `check_course_enrollment`, `check_booking_fields_required`, `check_session_member_constraints`, `check_session_starts_in_future`, `enforce_session_booking_window` (admin-configurable calendar-month limit on inserts and reschedules), `enforce_decentralized_host_rule`, `auto_delete_empty_sessions`, `check_max_courses_limit`, `route_restricted_join`, `resolve_join_poll`.
- All RLS policies (session caps, gender + course visibility, messages, poll votes) — every table has RLS on, nothing left wide open by default.
- Auth domain-gating hook (`@mail.utoronto.ca` only, server-side).
- A small shared TS helper layer: typed Supabase client, an error-mapper so trigger rejections turn into field-level errors instead of generic 500s.

### 3. Prerequisites & Inputs
- Phase 1 field names/status values finalized.
- Supabase project linked (already done).

### 4. Definition of Done (DoD)
- Every table/trigger/policy exists and you've personally tested it with **at least one deliberate "break it" attempt per rule** — e.g., manually querying `study_sessions` as a male test user to confirm `Women only` rows don't come back, and creating/rescheduling a session beyond the configured booking window through the API.
- Booking-window boundary tests confirm a start at the configured limit is accepted, a later start is rejected, changing the setting affects new writes immediately, and existing sessions are unchanged.
- Run through the adversarial tests from PRD §6.2 that are DB-only at this stage (RLS bypass attempts via direct queries) — you don't need the UI for these, just a second test Supabase user and the SQL editor or a quick script.
- All schema/trigger code committed via **solo workflow**, merged to `dev`.
- Migrations replay cleanly on a fresh database (useful to know your dev environment can be rebuilt if something breaks).

### 5. Out of Scope
- No feature UI yet.
- No admin UI (just the `app_settings` table and the fact that only elevated access can write to it).
- No load testing — not relevant at this scale, and not in PRD scope anyway.

---

## Phase 3: Access, Authentication & Onboarding
**Estimated time: 8–12 hrs (~1 week)**

> **MVP status: DONE**, except AUTH-9 (suspended users blocked at the middleware
> layer), MUST-SHIP item K1 on Jan 1, and sign-in codes replacing the magic
> link, MUST-SHIP item Q3 on Jan 3–4. See §0.1.

### 1. Overview & Goal
Get a real user from "types their UTM email" to "lands on the feed, fully onboarded." This is usually faster than it sounds because Supabase Auth does the heavy lifting — most of the time here is wiring and testing the redirect/guard logic.

### 2. Key Deliverables
- Sign-in form with an emailed one-time code (built first as a magic link), client-side domain check.
- Middleware: unauthenticated → sign-in; onboarding-incomplete → forced onboarding redirect.
- Onboarding form (name, gender, up to 6 courses) wired to the Phase 2 triggers.
- Redirect to feed on completion.

### 3. Prerequisites & Inputs
- Phase 1 wireframes for these two screens.
- Phase 2 auth hook, `users`/`user_courses` triggers already built.

### 4. Definition of Done (DoD)
- All the AUTH acceptance criteria from the PRD pass manually: valid UTM email works, `@utoronto.ca`/`@gmail.com`/spoofed domains are rejected (test this with a direct API call too, not just the form).
- Abandoning onboarding mid-way and coming back correctly re-routes to onboarding.
- Merged via **solo workflow**.

### 5. Out of Scope
- No social login.
- No profile-editing screen yet (that's bundled into Phase 8).

---

## Phase 4: Session Creation
**Estimated time: 12–18 hrs (~1–1.5 weeks)**

> **MVP status: DONE (Dec 26).** Tasks B3, B4 and C1–C3 in
> [TODO.md](TODO.md). The redirect target after creating a session is still a
> stub page; that is Phase 5's F2/G1.

### 1. Overview & Goal
The form that everything else depends on. Mostly form-building work since the hard validation logic already lives in Phase 2's triggers — this phase is about surfacing those rejections as readable, field-level errors instead of generic failures.

### 2. Key Deliverables
- `/sessions/new` form: required session title, course (enrolled-only), date/time within the admin-configured booking window, location, UTM-booking conditional fields, spots, gender preference, optional note with char counter. The date/time picker disables selections beyond the configured boundary; the database remains authoritative for stale forms and direct API calls. Sessions are instant-join; there is no approval toggle per PRD §3.2.
- Client-side validation mirroring the DB rules (convenience only — DB is still the real gate).
- Field-level error mapping from trigger rejections.
- Redirect to the new session's detail page.

### 3. Prerequisites & Inputs
- Phase 1 wireframe.
- Phase 2 trigger chain already working.
- Phase 3 auth context (enrolled courses available).

### 4. Definition of Done (DoD)
- Everything in the PRD's §3.2 acceptance criteria passes: valid creation works and auto-adds you as host; over-cap/past-date/overlap/missing-booking-field attempts all get specific, per-field errors; a date/time beyond the booking window is unavailable in the picker and rejected through a direct API call; a direct API call with a non-enrolled course still gets rejected.
- Merged via **solo workflow**.

### 5. Out of Scope
- No editing/cancelling yet (Phase 6).
- No feed to find it in yet (Phase 5).

---

## Phase 5: Session Feed & Discovery
**Estimated time: 12–18 hrs (~1–1.5 weeks)**

> **MVP status: DONE (Dec 29), reduced.** Tasks D1–G2. Course filter only; no realtime spot
> counts (refetch-on-focus instead); 50-row cap instead of pagination. See §0.1.

### 1. Overview & Goal
The browse loop. Since the hard visibility rules (gender/course filtering) are already enforced at the RLS layer from Phase 2, this phase is mostly UI: rendering what the database already correctly returns or withholds.

### 2. Key Deliverables
- Feed page with pagination, soonest-first sort, `Completed`/`Cancelled` excluded.
- Filter bar: course, date range, location type, spots, gender (auto-applied, overridable).
- Session card component wired to live data.
- Session detail page base layout (actions themselves stubbed/finished in Phases 6–7).
- Realtime spot-count updates.
- 404 / Unauthorized pages.

### 3. Prerequisites & Inputs
- Phase 1 wireframes.
- Phase 2 RLS already enforcing the hard visibility rules.
- At least a couple of test sessions from Phase 4 to query against.

### 4. Definition of Done (DoD)
- Gender/course visibility re-confirmed through the actual UI (not just the raw DB test from Phase 2) — log in as your test accounts and confirm the feed itself hides what it should.
- Filters update results without a full reload.
- Works at a narrow (375px) viewport with no horizontal scroll.
- Merged via **solo workflow**.

**Checkpoint:** this is a reasonable point to do a first `dev → main` merge if you want a working (if incomplete) deployed build to poke at on your phone between study sessions.

### 5. Out of Scope
- No join/host-control logic yet.
- No chat.

---

## Phase 6: Joining, Threshold Control & Session Lifecycle
**Estimated time: 18–25 hrs (~1.5–2 weeks)**

> **MVP status: DONE (Dec 31), reduced.** Tasks H1–J2. Join, leave, solo-host
> cancel and a flat My Sessions. Host *edit* and *remove member* are POST-MVP. Ignore the
> "threshold control", "request-to-join" and "restricted-user" text below —
> PRD v2.3 replaced all of it with instant-join and a single persistent host.
> See §0.1.

### 1. Overview & Goal
The trickiest UX logic in the app: host control that disappears live the instant a 2nd person joins, with no refresh. Budget extra time here — the Realtime wiring plus the "nothing renders, not just disabled" requirement takes more fiddling than it sounds like.

### 2. Key Deliverables
- Instant-join and request-to-join flows, with optimistic UI + rollback.
- Host control panel, conditionally rendered (<2 members), reacting live to Realtime membership changes.
- Leave-session action, wired to auto-delete-when-empty.
- Computed status badges across feed/detail.
- "My Sessions" view.
- Confirmation dialogs for cancel/leave/remove.

### 3. Prerequisites & Inputs
- Phase 2 triggers already built.
- Phase 5 feed/detail base already live.

### 4. Definition of Done (DoD)
- The real-time stress test: open the session as host in one browser/tab, join as a second test user in another, confirm host controls vanish on the host's screen with zero refresh.
- A direct API call to edit/cancel/remove at ≥2 members gets rejected by the DB, independent of what the UI shows.
- A non-host user can't reach host-only routes directly.
- Leaving behavior (including "last member leaves → session deleted") confirmed.
- Merged via **solo workflow**.

### 5. Out of Scope
- No restricted-user override logic yet (Phase 8).
- No chat (Phase 7).

---

## Phase 7: In-Session Chat
**Estimated time: 10–16 hrs (~1–1.5 weeks)**

> **MVP status: POST-MVP** (Jan 11–30, item 2). Schema and grace-period RLS
> already exist; this is UI only. See §0.1.

### 1. Overview & Goal
A scoped, Realtime chat with a post-session grace period. Smaller than it looks — the RLS policy (Phase 2) does the hard access-control work; this phase is UI plumbing plus the grace-period countdown display.

### 2. Key Deliverables
- Chat panel, members-only rendering.
- Message list with sender name, timestamp, auto-scroll.
- Realtime message delivery (no polling).
- Grace-period UI: "closes in X days" indicator, then disabled input + archive notice once it lapses.

### 3. Prerequisites & Inputs
- Phase 2 `messages` RLS already built.
- Phase 6 membership state reliable.

### 4. Definition of Done (DoD)
- Two test accounts see messages appear live with no refresh.
- A non-member's direct query/insert attempt both fail.
- Boundary test: a message right before grace-period expiry succeeds, right after fails.
- Chat text is escaped/sanitized on render (quick manual test: try pasting `<script>alert(1)</script>` into a message and confirm it doesn't execute).
- Merged via **solo workflow**.

### 5. Out of Scope
- No file sharing, no voice/video, no notifications (all excluded in PRD).

---

## Phase 8: Trust & Safety (Gender, Reporting, Restricted Users, Appeals)
**Estimated time: 25–35 hrs (~2–2.5 weeks)**

> **MVP status: SPLIT.** The `/suspended` page and the AUTH-9 suspension guard
> in `proxy.ts` MUST SHIP. Reporting UI, warnings, the suspension workflow and
> appeals are POST-MVP (item 3). Gender enforcement itself is already live at the
> DB layer and is verified through the UI on Jan 6. Ignore the restricted-user
> and join-poll text below. See §0.1.

### 1. Overview & Goal
The most feature-dense phase in the app — reporting, the restricted-user state machine, member polls, and appeals all live here. This is the other phase worth giving yourself real buffer on; the restricted-user join logic (pending-override below 2 members, group poll at 2+) has more edge cases than anything else in the PRD. Consider splitting this into 2–3 smaller feature branches (reporting, restricted-join mechanics, appeals) rather than one giant one, so you get working checkpoints along the way instead of one long slog.

### 2. Key Deliverables
- Report action + modal (category + optional description) → `reports` insert.
- Restricted-user reduced caps wired into Phase 4/6 flows.
- Host-facing "this user has been reported" flag, time-boxed, visible only to the relevant evaluator(s).
- <2-member override: restricted user's join always becomes a pending request, regardless of the session's approval setting.
- ≥2-member poll: poll creation, per-member vote casting, "vote pending"/"under review" states, majority-resolution logic.
- Profile area additions: restriction status, single appeal per restriction period (≤300 chars), outcome shown in-app.

### 3. Prerequisites & Inputs
- Phase 2: `route_restricted_join`, `resolve_join_poll`, `reports`/`appeals` schema already built.
- Phase 6 join flow already functional to layer this onto.

### 4. Definition of Done (DoD)
- Gender-enforcement re-confirmed through the real UI/feed (both directions: male blocked from `Women only`, female blocked from `Men only`).
- Report submission creates a correct `pending` row.
- Restricted-user caps, the <2-member pending-override, and the ≥2-member poll all behave per PRD §3.9 — test each path with a manually-flagged test account (you can set `is_restricted = true` directly in the DB for testing before the admin console in Phase 9 exists).
- The restriction flag never leaks outside the specific evaluator(s) — no public visibility anywhere.
- Appeal submission blocked while one's already pending.
- Report/appeal free text is sanitized on render.
- Each sub-piece (reporting / restricted-join mechanics / appeals) merged separately via **solo workflow** as it's finished, rather than one big merge at the end.

**Checkpoint:** second `dev → main` merge here is reasonable — this closes out the last genuinely complex feature phase.

### 5. Out of Scope
- No admin review UI yet (Phase 9) — you're testing this phase's DB-level behavior directly for now.
- No AI moderation, no public reputation scores, no notifications (all excluded in PRD).

---

## Phase 9: Admin Console
**Estimated time: 13–19 hrs (~1 week)** (+3–4 hrs for the gender-correction support action added in PRD v2.3)

> **MVP status: POST-MVP** (item 8); `/admin/users` + `admin_set_user_gender`
> is LATER. Until then you are the only admin and you act via the Supabase SQL
> editor. See §0.1.

### 1. Overview & Goal
The internal control surface — four simple, password-gated pages. This is usually the most relaxing phase after Phase 8: low UI complexity, and it finally lets you test Phase 8's restricted-user flow end-to-end instead of hand-editing the database.

### 2. Key Deliverables
- `/admin/reports`: queue, Verify/Dismiss, wired to `verified_report_count` + threshold check.
- `/admin/appeals`: queue, Grant/Deny, wired to clear restriction on Grant.
- `/admin/settings`: form for all the `app_settings` values.
- `/admin/users`: look up a user by UTM email and correct their gender on request, with a required reason (PRD §3.7.1).
  - Migration: `admin_set_user_gender(user_id, new_gender, reason)` `SECURITY DEFINER` RPC. Checks `is_admin`, rejects no-op changes, updates `users.gender`, removes the user from active/upcoming sessions they're no longer eligible for (via `session_members` delete, so host succession/dissolution run as usual), writes `audit_log`, enqueues the user's notification.
  - DB tests in `scripts/db_tests.ts`: non-admin call rejected; ineligible memberships removed and eligible ones kept; host succession on a removed host; audit + outbox rows written.
- Admin auth gate separate from the student auth path.

### 3. Prerequisites & Inputs
- Phase 2 schema/RLS for `reports`/`appeals`/`app_settings`.
- Phase 8 producing real report/appeal rows to act on.
- Phase 6 leave/host-succession path (the gender correction reuses it) and the Phase 8 `audit_log` + email outbox.

### 4. Definition of Done (DoD)
- A non-admin account can't reach any `/admin/*` route or write `app_settings` directly.
- Verifying a report on a test account actually flips on the Phase 8 restricted-user behavior for that account (confirms the full loop works, not just each half in isolation).
- Granting an appeal immediately reverts that behavior.
- Setting changes take effect without a redeploy.
- Correcting a test user's gender from `/admin/users` removes them from now-ineligible sessions, keeps their other sessions, and shows up in the audit log; a non-admin calling the RPC directly is rejected.
- Merged via **solo workflow**.

### 5. Out of Scope
- No analytics dashboard, no bulk actions, no admin user management beyond the gender correction (assume you're the only admin, provisioned manually). No in-app "request a gender change" form; requests arrive by email.

---

## Phase 10: Quality Assurance, Edge Cases & Security Pass
**Estimated time: 15–22 hrs (~1.5–2 weeks)**

> **MVP status: REDUCED TO MUST SHIP.** Jan 8 feature freeze, Jan 8–9 core-flow
> and mobile QA with all five test accounts, plus the Jan 6 RLS matrix through
> the real UI. The full PRD §3.1–§3.9 / §6.2 / §6.3 checklist is LATER. See §0.1.

### 1. Overview & Goal
A solo-scale version of a QA pass: no dedicated QA environment or team, but a deliberate, checklist-driven pass through every edge case and adversarial scenario in the PRD, done as its own dedicated block of time rather than squeezed in between feature phases. This is where you catch the stuff that "worked when I built it three weeks ago" but silently broke since.

### 2. Key Deliverables
- A written checklist (can just be a markdown file or a spreadsheet) covering every acceptance criterion and edge case from PRD §3.1–§3.9, §6.2, §6.3.
- A pass through that checklist against the current `dev` build, using your handful of test accounts (male/female, enrolled/not-enrolled, restricted/not, admin/not).
- Specific re-tests of the scariest items: gender RLS bypass, course-visibility bypass, message access bypass, host-route bypass by a non-host, auth domain edge cases, HTML/script injection in every free-text field, the real-time threshold stress test, the restricted-user cap/poll/pending behavior, admin-route lockout, chat grace-period boundary.
- A short bug list (just note what's broken and how bad) and fixes for anything that would actually break the app or leak data (P0s) and anything clearly launch-blocking.

### 3. Prerequisites & Inputs
- Phases 2–9 merged to `dev`.
- Your existing set of test accounts (reuse the ones from earlier phases — no need to provision more).

### 4. Definition of Done (DoD)
- Every item on your checklist has a pass/fail result.
- Zero known P0s (data loss, auth bypass, crashes) left unfixed.
- Fixes merged via **solo workflow**.
- `dev` feels stable enough that you'd be comfortable using it yourself for a real study session.

### 5. Out of Scope
- No automated test suite (manual only, as in the original PRD).
- No formal pen test, no load testing — not realistic or necessary at this scale.

---

## Phase 11: Launch
**Estimated time: 6–10 hrs active work, plus a ~1–2 week closed-beta observation window**

> **MVP status: MUST SHIP — Jan 10, 2027.** Uptime monitoring is POST-MVP.
> See [MVP_PLAN.md](MVP_PLAN.md) for the deploy-day task list.

### 1. Overview & Goal
Push `dev` to `main`, watch it closely for a bit, then open it up. As a solo dev your "closed beta" is really just "get some real classmates using it and watch logs more closely than usual" — no formal beta program needed.

### 2. Key Deliverables
- Final smoke test on `dev` right before merging.
- Confirm production Supabase project is seeded correctly (real course catalog, right `app_settings` defaults) and isolated from dev.
- Basic uptime monitoring turned on (e.g. UptimeRobot — free tier is fine).
- `dev → main` merge, triggering Vercel's deploy.
- Post-merge smoke test on the live URL.
- Share it in a few UTM course Discords/group chats (the PRD's "≥3 community channels" target) and watch for real sessions getting created.

### 3. Prerequisites & Inputs
- Phase 10 checklist complete with no open P0s.
- Production Supabase project already linked.

### 4. Definition of Done (DoD)
- `dev → main` merged, deploy succeeds, smoke test passes on the live site.
- Monitoring active.
- Posted to a handful of UTM channels; at least a few real sessions get created and some complete their lifecycle.
- No P0s surface in the first couple of days you're watching closely.

### 5. Out of Scope
- No paid marketing, no canary/gradual rollout — just a normal deploy.
- No multi-campus anything (UTM only).

---

## Phase 12: Post-Launch — Keeping It Alive
**Estimated time: ~3–5 hrs to set up the habits, then ongoing light maintenance (budget ~2–4 hrs/week afterward, less than the build phases)**

> **MVP status: starts Jan 11, 2027**, alongside the testing window. See §5 of
> [MVP_PLAN.md](MVP_PLAN.md) for tester recruiting and feedback
> collection.

### 1. Overview & Goal
The lightweight, sustainable version of "ops": a simple hotfix habit, a quick weekly glance at logs, and a backlog list for the stuff you're deliberately not building yet. This phase isn't really "finished" — it's the steady state the project settles into.

### 2. Key Deliverables
- **Hotfix habit:** if something breaks in production, branch `feature/hotfix-XX` straight off `main`, fix it, merge to `main` (deploys immediately) and back-merge into `dev` so they don't drift apart.
- **A weekly 15–20 minute check-in:** skim Supabase logs, Vercel function logs, and your uptime monitor for anything odd. Doesn't need to be more formal than that at this scale.
- **Confirm Supabase's automatic backups are on** for the production project (they are by default, but it's worth actually checking once rather than assuming).
- **A backlog note** (even just a markdown file) listing the PRD's explicitly-deferred post-launch ideas (real room-booking integration, file sharing, multi-campus) so they're captured but not accidentally started.

### 3. Prerequisites & Inputs
- Phase 11 complete, product live.

### 4. Definition of Done (DoD)
- You've used the hotfix pattern at least once (for real, or as a dry run) and confirmed `main` and `dev` don't end up permanently out of sync.
- Weekly check-in habit is actually happening, not just planned.
- Backup setting confirmed (not just assumed).

### 5. Out of Scope
- None of the PRD §7 post-launch ideas get built here — logged only.
- No paid monitoring/alerting tools, no formal SLAs — overkill for a solo student project.

---

## Appendix: Original Term Planning (superseded)

Kept for reference. This was the pre-deadline plan, at ~15 hrs/week across a full
semester. It is **not** the plan of record — see §0.1 and
[MVP_PLAN.md](MVP_PLAN.md).

| Block | Phases | ~Weeks (at 15 hrs/wk) |
|---|---|---|
| Foundation | 1–2 | 3–4 weeks |
| Core app loop | 3–6 | 5–6 weeks |
| Safety & admin | 7–9 | 4.5–5.5 weeks |
| Polish & ship | 10–11 | 2.5–3.5 weeks |
| **Total build** | **1–11** | **~15–19 weeks** |
| Ongoing | 12 | indefinite, ~2–4 hrs/week |

The Jan 10 plan does not compress that 15–19 weeks into three. It ships a
deliberately narrower product — Phases 7, 8 (most of it) and 9 are explicitly
out — and relies on Phases 1–3 already being done and Phase 2's database rules
already being tested (2,408 lines / 14 groups in `scripts/db_tests.ts`).
