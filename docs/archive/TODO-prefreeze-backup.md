# TODO

---

## Phase 4 — Session Creation

### Bugs / correctness
- [x] **Wrong redirect after creation** — now inserts with `.select("id").single()` and redirects to `/sessions/[id]` (stub page; the real detail page is Phase 5).
- [x] **Gender preference label** — the select trigger shows the internal DB value (`men_only`) instead of the human label ("Men Only"). Fixed with the `items` prop on `<Select>`.
- [x] **Host gender not checked on session create (DB gap)** — fixed in migration `20261219120000`: `enforce_host_gender_eligibility` (BEFORE INSERT) rejects a host whose gender doesn't match the session's preference. DB tests: group 13 in `scripts/db_tests.ts`.
- [x] **Gender preference is immutable** — `prevent_gender_preference_change` (same migration) rejects any change after creation, so there's no edit case to check. PRD v2.3 §3.5.1 / §3.7 updated to match.
- [x] **User gender is immutable** — same migration revokes table-wide writes on `users` and grants UPDATE on `first_name`, `last_name` only. DB tests: group 14. PRD v2.3 §3.7 updated; admin correction path added as §3.7.1 (see Phase 9).
- [ ] **Show only eligible gender options in the form** — "Prefer not to say" → only "Open to all"; Male → hide "Women only"; Female → hide "Men only". Convenience only — the DB trigger is the gate.

### Error handling
- [ ] **Map trigger errors to field-level messages** — the form currently shows a generic "Failed to create session" on any DB error. Parse the trigger's error message and surface it inline (schedule conflict, host cap reached, past start time, booking fields missing, etc.).
- [ ] **Cap-reached: replace form with a message** — when the user has already hit the hosted-session cap, the `/sessions/new` page should display a clear "You've reached your session limit" message instead of rendering the form.
- [ ] **Cap-reached: disable create-session button elsewhere** — on the feed (and anywhere else a "Create Session" button appears), disable it and show a tooltip/message when the user is at their cap.

### Polish (do last in this phase)
- [ ] Clean up create-session page layout and form spacing.
- [ ] Mobile + tablet responsiveness pass on the create-session form.

---

## Phase 5 — Feed & Discovery

### Feed page (`/feed`)
- [ ] Query `study_sessions` for `upcoming` status, sorted `starts_at ASC`, scoped to enrolled courses (RLS handles this automatically — just query normally).
- [ ] Pagination (or load-more) on the feed.
- [ ] Empty state: "No upcoming sessions for your courses" with a prompt to create one.
- [ ] Loading skeleton while sessions are fetching.
- [ ] Error state if the fetch fails, with a retry button.

### Session card component
Fields to show (per PRD §3.3): course code, date/time, location, spots remaining, optional note, status badge.
- [ ] Build the session card component.
- [ ] Status badge: Upcoming / Full / Ongoing (derive from `status` field).
- [ ] Do **not** show the host's first name on the card — that's detail-page only per the PRD.

### Filter bar
- [ ] Course filter — options sourced from the user's own `user_courses` only, never the full catalog.
- [ ] Date range filter — Today / This Week / Any.
- [ ] Location type filter — On-campus / Online / Any.
- [ ] Gender preference filter — auto-applied from the user's profile; overridable within what the user is eligible to see ("Prefer not to say" users get no override option since RLS already hides gendered sessions from them).
- [ ] Filters update results without a full page reload.

### Session detail page (`/sessions/[id]`)
- [ ] Build the base layout: title, course, date/time, location, host first name, spots, gender preference, note, status badge, UTM booking info (if present).
- [ ] Handle `Full` sessions: render the page normally with a "Full" indicator and a disabled join button — do not 404 or hide it.
- [ ] Stub the **Join** button (wired up for real in Phase 6).
- [ ] Unauthorized / wrong-course / wrong-gender access: show a dedicated "You don't have access to this session" page, not a 404.
- [ ] 404 page for a session that doesn't exist.

### Realtime (spot count on feed cards)
- [ ] Subscribe to `study_sessions` changes on the feed via Supabase Realtime.
- [ ] When a session in the loaded feed fills up (`spots_remaining` reaches 0): update its badge to `Full` and disable its join button live — without a page refresh.
- [ ] A session that fills up does not disappear from an already-loaded feed; fresh feed queries exclude it.

---

## Phase 9 — Admin Console

### Admin gender correction (PRD §3.7.1)
- [ ] Migration: `admin_set_user_gender(user_id, new_gender, reason)` `SECURITY DEFINER` RPC — check `is_admin`, reject no-op changes, update `users.gender`, delete `session_members` rows for active/upcoming sessions the user is no longer eligible for (host succession/dissolution then run through `handle_host_departure`), write `audit_log`, enqueue the user's notification.
- [ ] DB tests: non-admin call rejected; ineligible memberships removed and eligible ones kept; removed host triggers succession (or dissolution if alone); audit + outbox rows written.
- [ ] `/admin/users` page: look up a user by UTM email, show current gender, set a new one with a required reason.
- [ ] Only act on requests sent from the account's own UTM email address.
