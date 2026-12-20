# TODO

---

## Phase 4 — Session Creation

### Bugs / correctness
- [ ] **Wrong redirect after creation** — currently goes to `/feed`; should go to `/sessions/[id]` for the new session.
- [ ] **Gender preference label** — the select trigger shows the internal DB value (`men_only`) instead of the human label ("Men Only"). Fix the `SelectValue` display.
- [ ] **Host gender not checked on session create/edit (DB gap)** — the gender eligibility check only runs inside `join_session()` (`init_schema.sql:438-440`). Nothing stops a Male or "Prefer not to say" host from creating a `women_only` session (or a Female / "Prefer not to say" host from creating a `men_only` one). Side effect: RLS `sessions_select_policy` then hides the session from its own host, so the post-insert `.select()` returns nothing and the redirect to `/sessions/[id]` breaks.
  - Enforce at the DB layer (`BEFORE INSERT OR UPDATE OF gender_preference` trigger on `study_sessions`, or a check in whatever path creates the session). The UPDATE case matters because hosts can edit gender preference (PRD §3.5).
  - The UI should then show only the options the user is eligible for ("Prefer not to say" → only "Open to all"). This is a convenience, not the gate.
  - Add DB tests to `scripts/db_tests.ts` for the rejected create and edit cases.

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
