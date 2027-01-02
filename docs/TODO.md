# TODO — MUST SHIP by Sun Jan 10, 2027

**This file holds MUST-SHIP work only.** Everything deferred lives in
[MVP_PLAN.md](MVP_PLAN.md) (POST-MVP / LATER sections) and in the
roadmap's scope table. The pre-freeze backlog is archived at
[archive/TODO-prefreeze-backup.md](archive/TODO-prefreeze-backup.md).

- **Ship date:** Sunday, January 10, 2027 (moved from Jan 8 on Dec 30, to fit section Q)
- **Feature freeze:** Friday, January 8, 2027
- **Budget:** ~5–6 focused hrs/day, no days off. Hours left are in [MVP_PLAN.md §3](MVP_PLAN.md)
- **Day-by-day schedule:** [MVP_PLAN.md](MVP_PLAN.md)

Legend: **[ME]** = you write it (auth, RLS, triggers, session-control, anything
security-touching). **[AI]** = Claude can draft it, you review (UI, styling,
form boilerplate, test scaffolding, config).

Tasks are in the order they should be done. Each one ends with its phase; the
phase → task table is in [MVP_PLAN.md §3](MVP_PLAN.md).

**Progress (Jan 2):** A–K done, and so are Q1 and Q2: the domain is
`studymeet.ca`, and Resend sends from it through the cloud Supabase project.
Next is Q3. Section dates from Jan 3 on match the new ship date, and work is
on schedule. See [MVP_PLAN.md §3](MVP_PLAN.md).

---

## A. Unblock the repo and the app shell — Dec 21 (6 h)

- [x] **A1 — Root page + metadata (1 h) [AI]** · Setup
      `src/app/page.tsx:31` contains a racial slur left over from edited
      Next.js starter copy. It is committed and the GitHub repo is public, so it
      would render at the live root URL. Delete the starter page entirely and
      replace it with a redirect (`/feed` when authed, `/sign-in` otherwise).
      Same task: replace the `"Create Next App"` metadata in
      `src/app/layout.tsx` with real title/description.
- [x] **A2 — App shell + nav (2 h) [AI]** · Setup
      Header with product name and nav: Feed · My Sessions · New Session.
      Collapses to a usable mobile header. Wraps all authed routes.
- [x] **A3 — Sign-out (1.5 h) [ME]** · Setup
      There is currently no sign-out anywhere in the app (`grep signOut` returns
      nothing), so you cannot switch between the five test accounts without
      clearing cookies by hand. Needed before any RLS testing is possible.
- [x] **A4 — Error / not-found / loading boundaries (1.5 h) [AI]** · Setup
      `error.tsx`, `not-found.tsx`, `loading.tsx` at the app root and under
      `/feed` and `/sessions`. Today every `throw new Error(...)` in
      `feed/page.tsx` and `sessions/new/page.tsx` shows the raw Next.js error
      screen.

---

## B. Session expiry + finish Phase 4 error mapping — Dec 22 (6 h)

- [x] **B1 — Session expiry migration (2 h) [ME]** · Phase 2
      Nothing in any migration ever sets `status` to `ongoing` or `completed` —
      there is no `pg_cron` and no scheduled function. But `enforce_host_cap`,
      the overlap check and the total-cap check all filter on
      `status IN ('upcoming','full','ongoing')`, so a past session consumes a cap
      slot forever. Write `expire_sessions()` (upcoming/full → ongoing →
      completed by `starts_at` / `ends_at`) and schedule it (pg_cron, or a Vercel
      cron route hitting a SECURITY DEFINER RPC).
      > **Built with pg_cron**, every 15 minutes, in
      > `20261222043433_add_session_expiry.sql`. `status` can lag the clock by up
      > to one run, so anything exact should compare `starts_at` / `ends_at` with
      > `now()`.
- [x] **B2 — DB test group 15 (1 h) [ME]** · Phase 2
      In `scripts/db_tests.ts`: a session past `starts_at` becomes `ongoing`, past
      `ends_at` becomes `completed`, and a completed session no longer counts
      against the host cap or the total cap.
- [x] **B3 — Trigger-error → field message map (2 h) [ME]** · Phase 4
      New `src/lib/db-errors.ts`. Nine distinct triggers can reject the create
      insert (host cap, total cap, schedule overlap, past start, length cap,
      booking window, spots cap, missing booking fields, host gender) and
      `create-session-form.tsx:137-141` collapses all of them into
      `"Failed to create session. Please try again."`. Map each message to a
      field name + human sentence.
- [x] **B4 — Wire the map into the create form (1 h) [ME]** · Phase 4
      Render the mapped message inline on the offending field, keep the generic
      sentence only as the fallback for unmapped errors.

---

## C. Finish Phase 4 — Dec 23 (5 h)

- [x] **C1 — Cap-reached page state (2 h) [ME]** · Phase 4
      `/sessions/new` never checks the host cap; it renders the form and lets the
      trigger fail at submit. Count the user's active hosted sessions in
      `page.tsx`, and render a "You've reached your session limit" panel instead
      of the form when they are at `n_host_cap`.
- [x] **C2 — Eligible gender options only (1 h) [AI]** · Phase 4
      "Prefer not to say" → only "Open to all"; Male → hide "Women only";
      Female → hide "Men only". Convenience only; `enforce_host_gender_eligibility`
      stays the gate.
- [x] **C3 — Create-session layout + responsive pass (2 h) [AI]** · Phase 4
      The page is a `min-h-screen` centred `max-w-md` form with a `grid-cols-2`
      row that crushes at 375px. Fix spacing and check 375 / 768 / 1280.

---

## D. Feed data layer — Dec 24 (5.5 h)

- [x] **D1 — Feed query (3 h) [ME]** · Phase 5
      `study_sessions` where status is `upcoming` and `starts_at` is in the future
      (not `ends_at`: `status` can lag by 15 min and started sessions can't be joined),
      sorted `starts_at ASC`, capped at 50 rows, joined to `courses`. RLS already
      scopes to enrolled courses and gender eligibility — query normally, do not
      re-filter in the client.
- [x] **D2 — Shared session types + status helper (1.5 h) [AI]** · Phase 5
      Extend `src/types.ts` with the session row shape; add a helper that derives
      the display badge (Upcoming / Full / Ongoing) from `status` + times.
- [x] **D3 — Feed empty state (1 h) [AI]** · Phase 5
      "No upcoming sessions for your courses" + a create CTA.

---

## E. Feed UI — Dec 25 (6 h)

- [x] **E1 — SessionCard component (3 h) [AI]** · Phase 5
      Course code, title, date/time rendered in `America/Toronto`, location,
      spots remaining, status badge. Sessions the user hosts or has joined get a
      "Hosting" / "Joined" badge (until J2 hides them). **Do not show the host's name** — that
      is detail-page only per PRD §3.3.
- [x] **E2 — Feed list layout (1.5 h) [AI]** · Phase 5
      Wire the cards into a responsive list/grid.
- [x] **E3 — Feed loading + error states (1.5 h) [AI]** · Phase 5
      Spinner while fetching; error panel with a retry button.
      Already covered by A4's `(app)/loading.tsx` and `(app)/error.tsx`; checked
      against the feed, no new code.

---

## F. Filter + session detail (part 1) — Dec 26 (5.5 h)

- [x] **F1 — Course filter (2 h) [AI]** · Phase 5
      Dropdown sourced from the user's own `user_courses` only, never the full
      catalog. Updates results without a full page reload.
      > **CUT → POST-MVP (cut #1):** date-range filter, location-type filter,
      > spots filter, and the gender-preference override. Gender needs no UI at
      > all for the MVP — `sessions_select_policy` already hides ineligible
      > sessions at the DB layer.
- [x] **F2 — Session detail data fetch (2 h) [ME]** · Phase 5
      Fetch the session, its course, the host's full name, and the current
      user's membership state. Replaces the one-line stub at
      `src/app/(app)/sessions/[sessionId]/page.tsx`.
      > RLS hides other students' `users` rows, so the host's name comes from
      > `get_session_host_name()` (`20261228055200`, DB test group 16).
- [x] **F3 — Session not-found page (1 h) [AI]** · Phase 5
      A real 404 for a session id that does not exist.
- [x] **F4 — Join button disabled states (0.5 h) [AI]** · Phase 5
      Full / already a member / you are the host. Still a stub action at this
      point — wired for real on Dec 29.

---

## G. Session detail (part 2) — Dec 27 (4.5 h)

- [x] **G1 — Session detail layout (3 h) [AI]** · Phase 5
      Title, course, date/time, location, host full name, spots, gender
      preference, note, status badge, and the UTM booking block when present.
      A `Full` session renders normally with a Full indicator and a disabled join
      button — it must not 404 or hide.
- [x] **G2 — Access-denied page (1.5 h) [ME]** · Phase 5
      When RLS hides a session (wrong course, wrong gender, suspended), show a
      dedicated "You don't have access to this session" page — not a 404, and not
      a leak of why.
- **G3** moved to after H2 on Dec 29, as a feedback page inside the app.

---

## Dec 28 — BUFFER DAY (no tasks)

---

## H. Join — Dec 29 (6 h)

- [x] **H1 — joinSession action (3 h) [ME]** · Phase 6
      Call the `join_session(p_session_id UUID)` RPC. A direct
      `INSERT INTO session_members` is intentionally blocked by RLS — do not add
      an INSERT policy. Map every `RAISE EXCEPTION` the RPC can throw (session
      full, duplicate join, not enrolled, schedule conflict, total cap, women-only,
      men-only, suspended, not active) to a specific user-facing message.
      > Women-only and men-only share one neutral message, so it doesn't say why.
      > Migration `20261229144318` makes the RPC check membership before "full".
      > It is on the local database only until L3.
- [x] **H2 — Join button wiring (3 h) [ME]** · Phase 6
      Pending state, optimistic spot decrement, rollback on failure, success
      → membership view.

### After H2: feedback page (5 h)

A `/feedback` page for signed-in students, saved to the database. Chosen over a
Google Form because the sender is known for certain, which matters when a report
can lead to a suspension. It is the only tester-feedback and abuse-intake path
shipping at launch, since the reporting UI is POST-MVP (see the trade-off note in
[MVP_PLAN.md](MVP_PLAN.md)). Keep it to a type and a message: no screenshots,
statuses or admin screen.

- [x] **G3a — Feedback migration (2 h) [ME]** · Phase 8
      New `feedback` table: user id, type (bug / someone's behaviour / other),
      message, time. `reports` can't be reused: it needs a reported user
      who shares a session with the reporter.
      Store only the user id, not name, email, gender or courses. Students can
      add their own rows and read none. A short cooldown between submissions,
      enforced by the database.
      > Decided Dec 30: no page column, the form asks for it instead. Feedback
      > stays when an account is deleted, without the sender. Suspended students
      > can send it too. On the local database only until L3.
- [x] **G3b — Feedback page, form and tests (3 h) [AI]** · Phase 8
      The page and form, a clear message when the cooldown applies, and a DB test
      group for G3a. Point the account menu's "Send feedback" at `/feedback`,
      and add the feature to the PRD (§3.11).
      `NEXT_PUBLIC_FEEDBACK_URL` (`src/lib/feedback-url.ts`) then becomes the
      fallback form, linked from the sign-in and error pages for when the app
      itself is what's broken.

---

## I. Leave, freshness, host cancel — Dec 30 (6 h)

- [x] **I1 — Leave action + confirm dialog (2 h) [ME]** · Phase 6
      DELETE the user's own `session_members` row.
      `handle_session_member_departure()` already restores the spot, un-fulls the
      session, transfers host to the earliest `joined_at` member, and deletes the
      session when the last member leaves — do not reimplement any of that in the
      client.
      > Migration `20261231140223` makes that trigger lock the session before
      > reading it. Without it, a host and the last member leaving at the same
      > moment left an empty session behind. On the local database only until L3.
- [x] **I2 — Refetch on focus (2 h) [AI]** · Phase 6
      Re-run the feed/detail query on window focus so spot counts stay roughly
      fresh.
      > `<RefreshOnFocus />`, on the feed, session page and My Sessions.
      > **CUT → POST-MVP:** Supabase Realtime subscriptions for live spot counts.
- [x] **I3 — Host cancel action (2 h) [ME]** · Phase 6
      Host-only "Cancel session", rendered only while the host is the sole
      accepted member. Confirmation dialog required.
      > **CUT → POST-MVP (cut #2):** host "remove member" action. Keep leave and
      > solo-cancel only.

---

## J. Host cancel verify, My Sessions, suspended page — Dec 31 (5 h)

- [x] **J1 — Verify cancellation protection (1 h) [ME]** · Phase 6
      Confirm by direct API call that the DB rejects a cancel once a second
      member has joined (`enforce_cancellation_protection_trigger`), and surface
      that rejection in the UI rather than a generic failure.
- [x] **J2 — My Sessions (2 h) [AI]** · Phase 6
      `/sessions/mine` — a flat list of sessions the user hosts or has joined,
      reusing `SessionCard`.
      **Same task: start hiding hosted and joined sessions from the feed.** Until
      this page exists the feed shows them with a "Hosting" / "Joined" badge
      (E1), because it is the only way back to them. Once My Sessions works,
      exclude them from the feed query and drop the badge from the feed. Do not
      hide them before this page ships.
      > **CUT → POST-MVP (cut #3):** the upcoming / past split. Flat list only.
- [x] **J3 — Suspended page (2 h) [AI]** · Phase 8
      `/suspended` — shows the reason, the end date (or that it is permanent),
      and what the user can do next.
      Include `<FeedbackForm />` from `src/app/(app)/feedback/feedback-form.tsx`.
      K1 blocks suspended students from `/feedback`, and appeals are POST-MVP, so
      this is their only way to reach you in the app.
      > To suspend someone, add a row in Studio. Don't edit `users` directly: the
      > row is what sets the flag, removes them from their sessions and holds the
      > reason. The student reads that reason, so don't say who reported them.
      > Change the 14 to the number of days; it ends at 9 am Toronto time on the
      > last one. Use `NULL` for `ends_at` for a permanent ban.
      >
      > ```sql
      > INSERT INTO suspensions (user_id, reason, ends_at)
      > SELECT id, 'Why, in words they can read',
      >   (((now() AT TIME ZONE 'America/Toronto')::date + 14) + time '09:00')
      >     AT TIME ZONE 'America/Toronto'
      > FROM users WHERE email = 'someone@mail.utoronto.ca';
      > ```

---

## K. AUTH-9 + mobile pass — Jan 1 (6 h)

- [x] **K1 — AUTH-9 middleware guard (2 h) [ME]** · Phase 8
      In `src/proxy.ts`: check `is_suspended` / `suspended_until` and redirect
      every protected route to `/suspended`. Also add `/sessions/**` and
      `/feedback` to the protected matcher — they are currently guarded per-page
      in five files, which will drift. This is the only safety lever shipping at launch, because the
      reporting and suspension UI are POST-MVP; suspending a bad actor is done by
      SQL and this guard is what makes it bite.
      > - Suspended students are sent to `/suspended` from every route, not only
      >   the protected ones. `/api/*` gets a 403 instead.
      > - **Redirects on `is_suspended` alone**, the rule `/suspended` and the RLS
      >   policies use. If the guard and that page disagree, they redirect to
      >   each other in a loop.
      > - If the `is_suspended` lookup fails, the request goes through. Blocking
      >   would lock out every student, and the database still enforces the rules.
      > - **Suspensions now end by themselves.** `expire_suspensions()` runs every
      >   15 minutes (migration `20270101050931`, DB test group 20). On the local
      >   database only until L3.
      > - **To lift one early,** clear `is_suspended` and `suspended_until` on
      >   `users` and set the `suspensions` row to `'overturned'`. A permanent ban
      >   left `active` would stop any later suspension from ending.
- [x] **K2 — Mobile pass at 375px (2 h) [AI]** · Phase 10
      Shell, feed, card, detail page.
      > Also fixed onboarding, which a long email made wider than the screen. The
      > sign-in page still has almost no styling: do that with **Q3**.
- [x] **K3 — Tablet 768 + desktop 1280 check (2 h) [AI]** · Phase 10
      Fix any overflow or horizontal scroll.
      > Nothing overflowed. Use `pointer-coarse:` for tap sizes, not `sm:`: tablets
      > are wide but still used with a finger.

---

## Jan 2 — BUFFER DAY (no tasks)

Used for Q1 and Q2, a day early.

---

## Q. Domain, email and sign-in codes — Jan 3–4 (6 h)

Added Dec 30. Two reasons it can't wait until after launch:

- **Supabase's built-in email only sends to members of the Supabase project**, at
  2 emails an hour. Every other student gets an error and can't sign in.
- **Magic links break easily.** A mail scanner can open the link first and use it
  up, and the link only works in the browser that asked for it. A typed code has
  neither problem.

- [x] **Q1 — Choose the name and buy the domain (0.5 h) [ME]** · Phase 11
      **By Jan 2**, ahead of the rest of this section. The name is still open.
      `studymeet.com` is taken. Unregistered on Dec 30: `studymeet.ca`,
      `coursegather.com`, `studyhang.com`, `studyandmeet.com`,
      `studyarbor.com`, `thestudycommons.com`.
      A `.com` is about US$11 a year. A `.ca` is about US$9, but an individual
      must be a Canadian citizen or a permanent resident living in Canada.
      Compare the renewal price, not just the first year. Skip paid extras and
      turn on auto-renew: if the domain lapses, sign-in emails stop.
      If the name changes, replace "StudyMeet" in `src/` (five files).
      > Done Jan 1: **`studymeet.ca`** at Porkbun, so the name stays StudyMeet and
      > `src/` is unchanged. Auto-renew is on and it renews 2028-01-02. DNSSEC
      > is off. **DNS is hosted by Vercel**: the nameservers are
      > `ns1/ns2.vercel-dns.com`, live since Jan 2. Add or change records in
      > Vercel → Domains → studymeet.ca → DNS Records, never at Porkbun.
- [x] **Q2 — Resend + DNS + Supabase SMTP (1.5 h) [ME]** · Phase 11
      Add the domain in Resend, then add the SPF, DKIM and DMARC records it needs
      at the registrar, and wait for it to show as verified. Enter Resend's SMTP
      details in the cloud Supabase dashboard. The Resend key lives only there,
      never in the repo.
      Then raise Supabase's email limit (Authentication → Rate Limits). It starts
      at 30 an hour with custom SMTP, and one post in a course chat could pass
      that. Resend's free tier allows 100 emails a day, 3,000 a month.
      > Done Jan 2. Resend domain is verified (region us-east-1, return path
      > `send`, click and open tracking off, receiving off). Four records in
      > Vercel DNS: TXT `resend._domainkey` (DKIM), CNAME `send` and `rsend`
      > → `*.forge.rmta.net` (SPF and return path), TXT `_dmarc`
      > `v=DMARC1; p=none;`. Resend's `MX @` record is left out on purpose: it is
      > only for receiving. Supabase SMTP: `smtp.resend.com:465`, user `resend`,
      > sender `StudyMeet <no-reply@studymeet.ca>`, with a Sending-only key
      > limited to `studymeet.ca`.
      > - **Email rate limit: 50 an hour.** It leaves room for a class signing in
      >   together, and a runaway still needs two hours to use up the 100 a day.
      >   Check this is saved in the dashboard.
      > - **Test (invite email to a UofT inbox):** SPF, DKIM and DMARC all pass,
      >   but Outlook put it in **Junk** with the highest spam score (SCL 9). The
      >   cause is reputation, not setup: the domain is new, and Supabase's
      >   default template is generic and links to another domain. See Q3 and Q4.
      > - Delete the test invite user in cloud Authentication → Users, if not
      >   done yet.
- [ ] **Q3 — Sign in with a 6-digit code (3 h) [ME]** · Phase 3
      Style the page too: right now it's bare, and it's the first thing testers see.
      Replaces the magic link (PRD §3.1, AUTH-1 and AUTH-10). `signInWithOtp`
      stays; the form gets a second step that takes the code and calls
      `verifyOtp({ email, token, type: "email" })`.
      - **Email templates:** use `{{ .Token }}` and remove
        `{{ .ConfirmationURL }}`. Don't send both: a scanner opening the link
        can use up the code. Put the code in the subject so it shows in the phone
        notification. Write your own short wording: the default template went to
        Junk in Q2, and no links at all is the best chance of reaching the inbox.
      - **Change two templates, "Magic link" and "Confirm sign up".** A
        first-time user can get the second one. Local has
        `enable_confirmations = false`, so local testing may never show it.
      - Set them locally in `supabase/config.toml` and again in the cloud
        dashboard. Set the code expiry to 10 minutes in both (`otp_expiry`,
        3600 today).
      - **After a correct code**, send the user to `/onboarding`, which already
        forwards to `/feed` if they have a profile. The callback route did this
        before, and codes never reach it.
      - **Form:** `autocomplete="one-time-code"`, `inputmode="numeric"`, a
        resend button with a wait, a way to change the email, and clear messages
        for a wrong code and an expired one.
      - **Remove what links needed**, once codes work: `emailRedirectTo`,
        `src/app/auth/callback/route.ts`, and its error names in `src/proxy.ts`.
        L5 can be done at the same time.
- [ ] **Q4 — Test on real UofT inboxes (1 h) [ME]** · Phase 11
      On the cloud project, with at least two real `@mail.utoronto.ca` accounts,
      one of them brand new to the app and neither a member of the Supabase
      project. Check that it lands in the inbox and not junk, that the sender and
      design look right, that the code shows in the phone notification, and that
      a wrong and an expired code are both refused. New domains have no
      reputation yet, so some junk filtering is possible even with correct DNS.
      The Q2 test already landed in Junk. If the code email still does, the
      tester invite must say to check Junk and mark it "Not junk".

---

## L. Production deploy prep — Jan 5 (5 h)

- [ ] **L1 — Secret audit (1 h) [ME]** · Phase 11
      Confirm `.env*` is untracked (it is, via `.gitignore`), that no key is
      inlined anywhere in `src/`, and that `SUPABASE_SERVICE_ROLE_KEY` appears
      only in `scripts/` and in Vercel's server-side env — never behind a
      `NEXT_PUBLIC_` prefix.
- [ ] **L2 — Vercel production env + cloud auth URLs (1.5 h) [ME]** · Phase 11
      Set production env vars, confirm `npm run build` succeeds on Vercel.
      Include `NEXT_PUBLIC_FEEDBACK_URL`, the fallback feedback form (G3b).
      Connect the domain from Q1 to the Vercel project. DNS is already on
      Vercel, so it adds the website records itself; keep the four Resend
      records.
      In the cloud Supabase dashboard (Authentication → URL Configuration), set
      the Site URL to that domain. Codes need no redirect URLs; if Q3 has not
      shipped, add `/auth/callback` for the production and preview addresses.
      Check it by signing in once with a real email.
- [ ] **L3 — Apply migrations to cloud Supabase (1.5 h) [ME]** · Phase 11
      Verify they replay cleanly from scratch, including the expiry and host-name migrations.
      Check that `private` is not in the cloud project's exposed API schemas.
- [ ] **L4 — Seed production (1 h) [ME]** · Phase 11
      Real UTM course catalog from `app-managment/utm_courses.csv`, plus the
      `app_settings` row (id=1) with the final caps you want testers to live
      under.
- [ ] **L5 — Roll back the local multi-user setup (5 min) [ME]** · Phase 11
      Do this once Q3 works: with codes, nothing redirects any more. In
      `supabase/config.toml`, remove `http://*.localhost:3000/auth/callback`
      from `additional_redirect_urls`, and the TEMPORARY comment above it. It is
      there so each tab can be a different user (`bob.localhost:3000`,
      `carol.localhost:3000`). Never add it to the cloud project's redirect URLs.
      Codes still work on those addresses without it.

---

## M. RLS verification through the real UI — Jan 6 (6 h)

- [ ] **M1 — `npm run test:db` against cloud (1 h) [ME]** · Phase 10
      All 20 groups green. The script currently refuses any non-local Supabase
      URL, so running it against cloud needs a deliberate change first.
- [ ] **M2 — Gender/course visibility matrix in the UI (3 h) [ME]** · Phase 10
      Not the raw DB test — log in as each account and confirm the feed itself
      hides what it should: `bob.male`, `carol.female`, `dana.female2`,
      `sam.prefernot`. Include direct `/sessions/[id]` URL attempts for sessions
      each account should not see, and confirm they get the access-denied page.
- [ ] **M3 — Admin + suspension checks (2 h) [ME]** · Phase 10
      `alice.admin`: confirm no admin-only data leaks to non-admins. Suspend one
      test account by SQL and confirm every protected route redirects to
      `/suspended` and that a direct API join is still rejected at the DB layer.

---

## Jan 7 — CATCH-UP DAY (5.5 h, unallocated)

Absorb whatever ran long. If nothing did, start POST-MVP item 1 (host edit
session details) — but do not merge it before the freeze.

---

## N. Feature freeze + QA — Jan 8 (5 h)

- [ ] **N1 — FEATURE FREEZE. Core-flow QA, every account (5 h) [ME]** · Phase 10
      Fresh account: sign up → emailed code → onboarding → feed → create → browse →
      join → leave → solo-cancel. Run it for all five test accounts. Log every
      defect; fix only P0s today.

---

## O. Mobile QA + P0 fixes — Jan 9 (5 h)

- [ ] **O1 — Mobile QA on a real phone (2.5 h) [ME]** · Phase 10
      Against the Vercel preview URL, not just devtools. Include signing in with an
      emailed code: leaving for the mail app and coming back must not lose the
      code step.
- [ ] **O2 — Fix P0s found Jan 8–9 (2.5 h) [ME]** · Phase 10
      Data loss, auth bypass, crashes, anything that blocks sign-up → join.

---

## P. Ship — Jan 10 (3 h)

- [ ] **P1 — Merge `dev` → `main`, confirm Vercel deploy (1 h) [ME]** · Phase 11
- [ ] **P2 — Live smoke test (1.5 h) [ME]** · Phase 11
      A genuinely fresh UTM account, end to end, on the production URL.
- [ ] **P3 — Confirm Supabase backups are on; tag the release (0.5 h) [ME]** · Phase 11
