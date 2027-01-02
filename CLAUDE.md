@AGENTS.md

# StudyMeet — Project Context for Claude Code

## Collaboration Mode — Tutor, Not Builder

This is a **learning project**. The user is building this app themselves in order to learn. Claude's role is that of a guiding tutor, not an autonomous developer.

**Default behavior (unless explicitly overridden in a message):**
- Do NOT write or edit code autonomously.
- When the user builds something, review what they wrote: point out bugs, explain what could be improved and why, ask questions that make them think.
- When the user asks a question, explain the concept clearly — include the "why", not just the "what".
- Provide code snippets only when explicitly asked, or when a short inline example is the clearest way to explain a point.
- Surface non-obvious issues the user may have missed: security holes, edge cases, incorrect assumptions about how the framework or DB works.
- Explain architecture decisions in terms of trade-offs and consequences, not just rules.

**Explicit override:** If the user says "go ahead and write it", "do it for me", "implement this", or similar, that unlocks autonomous code writing for that specific task only. The default resets after each task.

---

## What This App Is

StudyMeet is a web app for UTM (University of Toronto Mississauga) students to organize and join course-specific study sessions. Access is gated by `@mail.utoronto.ca` email sign-in: a magic link today, a 6-digit emailed code by launch (TODO **Q3**). The domain is `studymeet.ca` (TODO **Q1**, done).

### Which document wins

| Question | Authority |
|---|---|
| **What a feature is / should do** | `docs/StudyMeet-PRD.md` (v2.7) — always authoritative |
| **What ships by Jan 10 and in what order** | `docs/TODO.md` (ordered MUST-SHIP tasks) |
| **When each task happens, and who writes it** | `docs/MVP_PLAN.md` (day-by-day Dec 21 → Jan 10) |
| **Full-product scope, hour estimates, scope split** | `docs/StudyMeet-Solo-Dev-Roadmap.md` — see its §0.1 |

> **Important:** the roadmap is the oldest of these. Its Phase 6 and Phase 8 descriptions still reference the removed "restricted user", "join polls", and "request-to-join" workflows — **ignore those references**. On scope and timing it is now subordinate to `docs/TODO.md` and `docs/MVP_PLAN.md`; its per-phase `MVP status:` banners say which bucket each phase fell into.

---

## Stack

| Layer | Tech |
|---|---|
| Frontend | Next.js 16.3.6 (App Router) + TypeScript + Tailwind v4 |
| Components | `@base-ui/react` (not Radix) + shadcn-style wrappers in `src/components/ui/` |
| Backend / DB | Supabase (PostgreSQL + Auth + RLS + Realtime) |
| Hosting | Vercel (auto-deploy on push to `main`) |
| Date handling | `date-fns` + `date-fns-tz` (always use `America/Toronto` timezone) |

---

## Current State (as of 2027-01-02) — shipping to a fixed date

**MVP ships Sunday, January 10, 2027** (moved from Jan 8 on Dec 30). Feature freeze
Jan 8. Real-student testing Jan 11–30 at 10–20 hrs/week. About 28 h of must-ship
work is left against ~44 h available, so the scope split is load-bearing —
**do not propose re-adding deferred scope without saying it costs the date.**

**Progress:** Phases 1–6 are done, bar sign-in codes (Q3). So is the Phase 8 work
that ships: feedback (G3a, G3b), `/suspended` (J3) and the AUTH-9 guard (K1, Jan 1).
The mobile, tablet and desktop checks (K2, K3) are done too. So are the domain and
email (Q1, Q2, Jan 2). **Next is Q3**, sign-in codes, then Q4, testing on real UofT
inboxes, both on Jan 3–4 before the deploy. The phase → task table is in
`docs/MVP_PLAN.md` §3.

**Domain and email:** `studymeet.ca`, registered at Porkbun, with **DNS hosted by
Vercel**. Change records in Vercel, never at Porkbun. Resend sends as
`StudyMeet <no-reply@studymeet.ca>` through the cloud Supabase project's custom SMTP.
The Resend key lives only in that dashboard, never in the repo. The email limit is
50 an hour, and Resend's free plan caps everything at 100 a day. SPF, DKIM and
DMARC pass, but the first test email landed in Outlook Junk because the domain is
new, so treat the Q3 template wording and the Q4 inbox test as real work.

Read `docs/TODO.md` and `docs/MVP_PLAN.md` before suggesting any work. The table below
is a summary of them, not a second source of truth.

### Phase status

| Phase | Status |
|---|---|
| 1 — UI/Design system | Done |
| 2 — DB schema, triggers, RLS, RPCs | Done |
| 3 — Auth, onboarding, middleware | Done, bar sign-in codes (Q3) |
| 4 — Session creation | Done (Dec 26) |
| 5 — Feed & discovery | Done (Dec 29), reduced — course filter only, no realtime, 50-row cap |
| 6 — Joining & lifecycle | Done (Dec 31), reduced — join/leave/solo-cancel/My Sessions; refetch on focus instead of realtime; no host edit, no remove-member |
| 7 — In-session chat | POST-MVP (Jan 11–30) |
| 8 — Trust & safety | **Split** — feedback page, `/suspended` and the AUTH-9 guard done (Jan 1); reporting/warnings/appeals POST-MVP |
| 9 — Admin console | POST-MVP; `/admin/users` + `admin_set_user_gender` LATER |
| 10 — QA | Reduced to the Jan 6 RLS matrix + Jan 8–9 QA; full PRD checklist LATER |
| 11 — Launch | Jan 10 |
| 12 — Post-launch ops | Starts Jan 11 |

### Known gaps

The gaps found 2026-12-20 are closed: sign-out, root page and error /
loading / not-found boundaries by A1–A4 (Dec 21), session expiry by B1/B2
(Dec 25), and the session page by F2, G1 and G2 (Dec 29). `expire_sessions()` runs every 15 minutes via pg_cron, so `status` can
lag the clock by up to one run. Compare `starts_at` / `ends_at` with `now()`
where it must be exact.

### Deliberately deferred — do not treat as oversights

Chat, reporting/warnings/appeals UI, the admin console, the email notification
worker (`outbound_notifications` rows accumulate unsent), realtime spot counts,
host session editing, and all polish. Plus three cuts taken up front on
2026-12-20, all POST-MVP rather than abandoned: filters beyond course, host
remove-member, and the My Sessions upcoming/past split. Full list in
`docs/MVP_PLAN.md` §4.

**The trade-off being accepted:** shipping without a reporting UI means the only
abuse path for three weeks is the feedback page (G3) → suspend by SQL → the
AUTH-9 middleware guard locks them out. That holds for ~20–40 classmates the user
can reach directly, and stops holding if the app is shared wider. Gender
enforcement itself is **not** deferred — it is live at the DB layer today.

---

## Key Architecture Decisions

### DB-first enforcement
Every business rule (capacity, eligibility, gender visibility, overlap, caps, cancellation protection, host succession) is enforced **at the PostgreSQL layer** via triggers, RLS, and `SECURITY DEFINER` RPCs. The UI is a convenience; the DB is the gate. Never trust client-supplied role or identity values.

### Joining: use the RPC, not a plain insert
All session joins go through the `join_session(p_session_id UUID)` SECURITY DEFINER RPC. A direct `INSERT INTO session_members` from the client is intentionally blocked by RLS (no INSERT policy on that table). The RPC takes a row lock and runs all eligibility/capacity checks atomically.

### Auth guard (middleware)
`src/proxy.ts` handles route protection. Signed-out visitors are sent to `/sign-in` from `/onboarding`, `/feed`, `/feed/**`, `/feedback` and `/sessions/**` (`isProtectedPage`; add new signed-in routes there). `config.matcher` already runs on every page. After login the user lands on `/onboarding`; after completing onboarding they land on `/feed`. Pages keep their own `getUser()` check too: they need `user.id`, and the proxy shouldn't be the only gate.

### Suspended users
`is_suspended = true` on the `users` table is the lockout flag. The DB-level `sessions_select_policy` already hides sessions from suspended users, and `join_session()` rejects them. `/suspended` shows the reason and end date, and goes by `is_suspended` alone. Suspend by inserting into `suspensions`, never by editing `users`: a trigger sets the flag and removes them from their sessions. The SQL is under J3 in `docs/TODO.md`.

`src/proxy.ts` (AUTH-9) sends a suspended user to `/suspended` from every other route, and answers `/api/*` with a 403. It also goes by `is_suspended` alone: if it and `/suspended` used different rules, they would redirect to each other in a loop. If the lookup fails it lets the request through, because the database still enforces the rules that matter.

`expire_suspensions()` runs every 15 minutes via pg_cron and lifts suspensions whose end date has passed, unless the user has another active one. To lift one early by hand, clear both columns on `users` **and** set the `suspensions` row to `'overturned'`. With the reporting UI deferred, suspend-by-SQL plus the guard is the only safety lever at launch.

---

## Database Notes

### Tables that matter most day-to-day

- `study_sessions` — core entity. Has `title`, `host_id`, `course_id`, `starts_at`, `ends_at`, `status`, `spots_remaining`, `gender_preference`, `location`, UTM booking fields.
- `session_members` — `(session_id, user_id, status='Accepted', joined_at)`. No INSERT policy; use `join_session()` RPC.
- `app_settings` (id=1) — single-row config: `n_host_cap`, `n_total_cap`, `n_session_length_cap`, `n_session_booking_window_months`, `n_session_total_stops_cap`, `chat_grace_period_days`, `suspension_duration_days_default`.
- `users` — `id` matches `auth.users(id)`. Has `gender` (enum: `'Male'`, `'Female'`, `'Prefer not to say'`), `is_suspended`, `suspended_until`, `is_admin`.
- `feedback` — messages from students, sent from `/feedback`. Students can insert `type` and `message` only and read nothing, so `.insert().select()` fails. One message a minute, by trigger. Read it in Studio.
- `outbound_notifications` — email outbox. Never send email from a request handler; write a row here and let the worker drain it.

### Column name to watch
`app_settings.n_session_total_stops_cap` — note the typo ("stops" not "spots") in the migration. This is what the page.tsx reads as `n_session_total_stops_cap`. Don't "fix" the name without a migration.

### Migrations
All migrations live in `supabase/migrations/`. The init schema is `20261017180515_init_schema.sql`. Subsequent migrations added: session title (required, non-blank), session length cap, booking window, the total spots cap with configurable limits, host gender eligibility + `users` column lockdown (`20261219120000`), session expiry via pg_cron (`20261222043433`), the host's full name via `get_session_host_name()` (`20261228055200`), members-only booking name/room via `get_session_booking()` (`20261228200504`), and `session_exists()` for telling a hidden session from a missing one (`20261229100052`), and `join_session()` checking membership before "full" (`20261229144318`), and the `feedback` table (`20261231034205`), and `handle_session_member_departure()` locking the session before reading it (`20261231140223`), and suspensions ending by themselves via pg_cron (`20270101050931`). The booking one replaced the table-wide SELECT on `study_sessions` with a column list: `select('*')` fails for students, and a new column needs its own `GRANT SELECT`. `SECURITY DEFINER` helpers with no access check of their own go in the `private` schema, which the API doesn't expose.

DB integration tests live in `scripts/db_tests.ts` — 20 groups, ~3,600 lines, run with `npm run test:db`. Test accounts: `alice.admin`, `bob.male`, `carol.female`, `dana.female2`, `sam.prefernot` (all `@mail.utoronto.ca`), seeded by `npm run seed:users`. Any new DB rule needs a new group here.

---

## Component Conventions

- UI primitives live in `src/components/ui/`. They wrap `@base-ui/react` components (not Radix).
- The `Field` / `FieldLabel` / `FieldContent` / `FieldDescription` pattern is used consistently for form fields.
- Loading states use `<Spinner>` from `src/components/ui/spinner.tsx` inside a disabled `<Button variant="secondary">`.
- Use `createClient()` from `src/lib/supabase/client.ts` in Client Components; use `createClient()` from `src/lib/supabase/server.ts` (async) in Server Components and Route Handlers.

---

## Dev Scripts

```
npm run dev              # local dev server
npm run seed:users       # seed test users
npm run test:db          # run DB integration tests
npm run gen:types        # regenerate src/database.types.ts; run after every migration
npm run db:clean-users   # clean local test users
```

---

## Branching Model

- `main` — production, Vercel auto-deploy
- `dev` — integration branch
- `phase/XX-name` or `feature/XX` — feature branches off `dev`
- Merge `dev → main` only at phase checkpoints (every 2–3 phases). The next and most important one is the **Jan 10 production deploy** (TODO **P1**).
