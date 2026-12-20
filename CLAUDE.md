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

StudyMeet is a web app for UTM (University of Toronto Mississauga) students to organize and join course-specific study sessions. Access is gated by `@mail.utoronto.ca` magic-link auth. The authoritative product spec is **`app-managment/StudyMeet-PRD.md` (v2.2)**. The execution roadmap is **`app-managment/StudyMeet-Solo-Dev-Roadmap.md`**.

> **Important:** The roadmap is an older document. Its Phase 6 and Phase 8 descriptions still reference the removed "restricted user", "join polls", and "request-to-join" workflows. **Ignore those references.** The PRD v2.2 is always authoritative. The roadmap is only useful for phase sequencing and time estimates.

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

## Current State (as of 2026-12-19)

### Completed

| Phase | Description | Status |
|---|---|---|
| Phase 1 | UI/Design System — component library, design tokens | Done |
| Phase 2 | Database schema, all triggers, RLS, RPCs | Done |
| Phase 3 | Auth (magic link), onboarding form, middleware | Done |
| Phase 4 | Session creation form | ~80% — see open items below |

### Phase 4 — Open Items (branch: `phase/04-session-creation`)

Tracked in `TODO.md`. Key issues:

1. **Gender label bug** — the gender preference `<Select>` trigger shows the internal DB value (`men_only`) instead of the human label ("Men Only").
2. **No creation error feedback** — DB trigger rejections (schedule conflict, host cap reached) show a generic "Failed to create session" message instead of specific, field-level errors.
3. **Cap reached UX** — when the user has hit the hosted-session cap, the create-session page should show a clear message instead of the form; the create-session button on other pages should also be disabled.
4. **Wrong post-creation redirect** — after creating a session the form redirects to `/feed`; it should redirect to `/sessions/[id]` for the new session.
5. **Layout/styling** — the create-session page needs cleanup and a mobile/tablet/desktop responsiveness pass.

### Not Yet Built (Phases 5–9)

| Phase | Description |
|---|---|
| Phase 5 | Feed & Discovery — `/feed` is a placeholder with no session cards, filters, or detail page |
| Phase 6 | Joining + Session Lifecycle — `join_session()` RPC exists in DB; no UI for join, leave, host controls, "My Sessions" |
| Phase 7 | In-session Chat — DB schema exists; no UI |
| Phase 8 | Reporting, Warnings, Suspended/Banned page |
| Phase 9 | Admin console (`/admin/reports`, `/admin/appeals`, `/admin/settings`) |
| Phase 10–12 | QA, launch, post-launch ops |

---

## Key Architecture Decisions

### DB-first enforcement
Every business rule (capacity, eligibility, gender visibility, overlap, caps, cancellation protection, host succession) is enforced **at the PostgreSQL layer** via triggers, RLS, and `SECURITY DEFINER` RPCs. The UI is a convenience; the DB is the gate. Never trust client-supplied role or identity values.

### Joining: use the RPC, not a plain insert
All session joins go through the `join_session(p_session_id UUID)` SECURITY DEFINER RPC. A direct `INSERT INTO session_members` from the client is intentionally blocked by RLS (no INSERT policy on that table). The RPC takes a row lock and runs all eligibility/capacity checks atomically.

### Auth guard (middleware)
`src/proxy.ts` handles route protection. Protected routes: `/onboarding`, `/feed`, `/feed/**`. After login the user lands on `/onboarding`; after completing onboarding they land on `/feed`. The `/sessions/**` routes also need auth guards — currently handled per-page, not in middleware.

### Suspended users
`is_suspended = true` on the `users` table is the lockout flag. The DB-level `sessions_select_policy` already hides sessions from suspended users. A dedicated "Banned page" UI is not yet built (Phase 8). AUTH-9 from the PRD (every request blocked for suspended users) is not yet enforced at the middleware layer.

---

## Database Notes

### Tables that matter most day-to-day

- `study_sessions` — core entity. Has `title`, `host_id`, `course_id`, `starts_at`, `ends_at`, `status`, `spots_remaining`, `gender_preference`, `location`, UTM booking fields.
- `session_members` — `(session_id, user_id, status='Accepted', joined_at)`. No INSERT policy; use `join_session()` RPC.
- `app_settings` (id=1) — single-row config: `n_host_cap`, `n_total_cap`, `n_session_length_cap`, `n_session_booking_window_months`, `n_session_total_stops_cap`, `chat_grace_period_days`, `suspension_duration_days_default`.
- `users` — `id` matches `auth.users(id)`. Has `gender` (enum: `'Male'`, `'Female'`, `'Prefer not to say'`), `is_suspended`, `suspended_until`, `is_admin`.
- `outbound_notifications` — email outbox. Never send email from a request handler; write a row here and let the worker drain it.

### Column name to watch
`app_settings.n_session_total_stops_cap` — note the typo ("stops" not "spots") in the migration. This is what the page.tsx reads as `n_session_total_stops_cap`. Don't "fix" the name without a migration.

### Migrations
All migrations live in `supabase/migrations/`. The init schema is `20261017180515_init_schema.sql`. Subsequent migrations added: session title (required, non-blank), session length cap, booking window, and the total spots cap with configurable limits.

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
npm run db:clean-users   # clean local test users
```

---

## Branching Model

- `main` — production, Vercel auto-deploy
- `dev` — integration branch
- `phase/XX-name` or `feature/XX` — feature branches off `dev`
- Merge `dev → main` only at phase checkpoints (every 2–3 phases)
