# StudyMeet — MVP Plan (Dec 21, 2026 → Jan 10, 2027)

**Ship date:** Sunday, January 10, 2027. Moved from January 8 on Dec 30, to fit
the domain, the email provider and sign-in codes (tasks Q1–Q4).
**Feature freeze:** Friday, January 8, 2027.
**Testing window:** January 11–30, 2027, with real UTM students.

**Authoritative docs:** product scope is [StudyMeet-PRD.md](StudyMeet-PRD.md) (v2.7).
Phase sequencing and hour estimates come from
[StudyMeet-Solo-Dev-Roadmap.md](StudyMeet-Solo-Dev-Roadmap.md). The ordered task list is
[TODO.md](TODO.md). This file is the schedule.

---

## 1. Budget and sanity check

| | Hours |
|---|---|
| Dec 21 – Jan 8 inclusive | 19 days |
| Focused hours per day | 5–6 (planning at 5.5) |
| Gross available | **104.5 h** |
| Less 2 buffer days (Dec 28, Jan 2) | −11 h |
| **Net available** | **93.5 h** |
| Named MUST-SHIP tasks | **88 h** |
| Jan 5 catch-up day (unallocated) | 5.5 h |
| **Slack beyond the 2 buffer days** | **0 h** |

This is the original Dec 21 budget, for the original Jan 8 ship date. For hours
left as of today, see §3.

Read that last line honestly: after cuts #1–#3 the plan has **two buffer days and
one catch-up day, and nothing else**. The estimates assume the database layer
genuinely works as tested, which is the plan's main bet — but it is a
well-supported bet (2,669 lines / 15 test groups of DB integration tests already
pass).

**If you fall more than one full day behind, cut in this order** rather than
compressing days:

1. `J2` My Sessions entirely → testers reach their sessions from the feed and
   from the post-creation redirect (−2 h)
2. `E3` feed loading/error states → ship the plain spinner only (−1.5 h)
3. `K3` tablet/desktop breakpoint pass → mobile + desktop only (−2 h)
4. `G1` session detail layout → drop the UTM booking block display (−1 h)

Do **not** cut from: `B1` session expiry, `K1` AUTH-9, `L1` secret audit, `M2`
the RLS matrix, `Q1`–`Q4` domain, email and sign-in codes (without them nobody
outside the Supabase project can sign in), or `N1`/`O1` QA. Those are the things that are expensive or
dangerous to discover after 40 students are using the app.

### Note on Dec 25 and Jan 1

You said no days off, so both are scheduled as normal working days. They are the
natural first candidates to swap with Dec 28 / Jan 2 if that changes — the work
on both days (`E` feed UI, `K` AUTH-9 + mobile) moves without reordering
anything else.

---

## 2. Who writes what

**[ME] — you write it.** Anything where a mistake is a security hole or a
silent data problem: auth and middleware, RLS, triggers and migrations, the
`join_session` / leave / cancel paths, host-control logic, secret handling, and
all verification. You should be the one who understands these well enough to
debug them live during the testing window.

**[AI] — Claude drafts it, you review.** UI components, styling, responsive
passes, form boilerplate, type definitions, empty/loading/error states, test
scaffolding, config.

Roughly **70 h [ME] / 27 h [AI]** across the plan.

---

## 3. Phases, progress and day-by-day

### Which tasks belong to which phase

Phase numbers are the ones in the
[roadmap](StudyMeet-Solo-Dev-Roadmap.md). The day tables below carry the same
number in their **Phase** column. Phases 7, 9 and 12 have no tasks before
launch.

| Phase | Tasks | Est. | Planned | Status |
|---|---|---|---|---|
| Setup (no roadmap phase) | A1–A4 | 6 h | Dec 21 | ✅ Done Dec 21 |
| 2 — Database (expiry gap) | B1, B2 | 3 h | Dec 22 | ✅ Done Dec 25 |
| 3 — Auth (sign-in codes) | Q3 | 3 h | Jan 3–4 | Not started |
| 4 — Session creation | B3, B4, C1–C3 | 8 h | Dec 22–23 | ✅ Done Dec 26 |
| 5 — Feed & discovery | D1–D3, E1–E3, F1–F4, G1, G2 | 21.5 h | Dec 24–27 | ✅ Done Dec 29 |
| 6 — Joining & lifecycle | H1, H2, I1–I3, J1, J2 | 15 h | Dec 29–31 | ✅ Done Dec 31 |
| 8 — Trust & safety (reduced) | G3a, G3b, J3, K1 | 9 h | Dec 29 – Jan 1 | ✅ Done Jan 1 |
| 10 — QA & responsive | K2, K3, M1–M3, N1, O1, O2 | 20 h | Jan 1 – Jan 9 | K2, K3 done Jan 1 |
| 11 — Launch | Q1, Q2, Q4, L1–L5, P1–P3 | 11 h | Jan 2 – Jan 10 | Q1, Q2 done Jan 2 |
| | **Total** | **96.5 h** (was 90.5) | | **68.5 h done, 28 h left** |

Phases 5 and 6 are one block of days each. Phase 8 is not: its tasks sit
inside other days (G3a and G3b after H2, J3 on Dec 31, K1 on Jan 1).

### Where we are — Jan 2

Phase 6 closed on Dec 31, its planned day: the core loop (sign up, find, join,
leave) works end to end. In Phase 8, the feedback page (G3a, G3b) and the
suspended page (J3) were done the same day, and the suspension guard (K1) on
Jan 1, along with the mobile, tablet and desktop checks (K2, K3).

Q1 and Q2 were done on the Jan 2 buffer day, a day early. The domain is
`studymeet.ca`, its DNS is hosted by Vercel, and Resend sends sign-in email
from it through the cloud Supabase project. SPF, DKIM and DMARC pass, but the
first test email landed in Outlook's Junk, so Q3's template and Q4's inbox
test matter more than planned. **Q3 is next.**

**Decided Dec 30:** ship on Jan 10 instead of Jan 8, and sign in with an emailed
6-digit code instead of a magic link. The two days pay for Q1–Q4 (6 h): the
domain, the email provider, the codes, and testing on real inboxes.

**28 h of work is left and about 44 h is available** (8 days × 5.5 h,
Jan 3 – Jan 10), so there is about 16 h of slack. That counts the Jan 7 catch-up day as a
working day. The day headings up to Jan 2 are the **original** dates; from Jan 3
on they are moved to the new ship date. If work slips further, use the cut list
in §1.

### Day by day

### Mon Dec 21 — Unblock the repo and the app shell (6 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| ✅ A1 — Delete the starter root page (contains a racial slur at `page.tsx:31`, committed to a public repo); replace with a redirect. Fix `layout.tsx` metadata. | Setup | 1 h | AI |
| ✅ A2 — App shell + nav (Feed · My Sessions · New Session) | Setup | 2 h | AI |
| ✅ A3 — Sign-out (does not exist anywhere today) | Setup | 1.5 h | **ME** |
| ✅ A4 — `error.tsx` / `not-found.tsx` / `loading.tsx` boundaries | Setup | 1.5 h | AI |

**Why first:** A1 is a public-repo liability. A3 gates everything else — without
sign-out you could not switch between the five test accounts, so no RLS work can be
verified.

### Tue Dec 22 — Session expiry + error mapping (6 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| ✅ B1 — `expire_sessions()` migration + schedule | 2 | 2 h | **ME** |
| ✅ B2 — DB test group 15 (expiry frees cap slots) | 2 | 1 h | **ME** |
| ✅ B3 — `src/lib/db-errors.ts`: 9 trigger messages → field + sentence | 4 | 2 h | **ME** |
| ✅ B4 — Wire the map into the create form | 4 | 1 h | **ME** |

**Why early:** without B1, every tester's cap clogs with dead sessions within
two weeks of launch, and it is a migration — you want it in the cloud DB well
before Jan 3.

### Wed Dec 23 — Finish Phase 4 (5 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| ✅ C1 — Cap-reached panel on `/sessions/new` | 4 | 2 h | **ME** |
| ✅ C2 — Eligible gender options only | 4 | 1 h | AI |
| ✅ C3 — Create-session layout + responsive | 4 | 2 h | AI |

**Phase 4 closes here** (actually closed Dec 26). Everything after this is new
surface.

### Thu Dec 24 — Feed data layer (5.5 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| ✅ D1 — Feed query (upcoming, future `starts_at`, `starts_at ASC`, 50-row cap) | 5 | 3 h | **ME** |
| ✅ D2 — Session types + status badge helper | 5 | 1.5 h | AI |
| ✅ D3 — Feed empty state | 5 | 1 h | AI |

### Fri Dec 25 — Feed UI (6 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| ✅ E1 — `SessionCard` (no host name — detail page only) | 5 | 3 h | AI |
| ✅ E2 — Feed list layout | 5 | 1.5 h | AI |
| ✅ E3 — Feed loading + error states | 5 | 1.5 h | AI |

### Sat Dec 26 — Filter + detail data (5.5 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| ✅ F1 — Course filter **(cut #1 applied: course only)** | 5 | 2 h | AI |
| ✅ F2 — Session detail data fetch (replaces the stub page) | 5 | 2 h | **ME** |
| ✅ F3 — Session not-found page | 5 | 1 h | AI |
| ✅ F4 — Join button disabled states | 5 | 0.5 h | AI |

### Sun Dec 27 — Detail layout (4.5 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| ✅ G1 — Session detail layout | 5 | 3 h | AI |
| ✅ G2 — Access-denied page (not a 404, no leak of why) | 5 | 1.5 h | **ME** |

**Milestone:** browse → open a session works end to end. Good point to deploy a
preview build and look at it on your phone.

### Mon Dec 28 — **BUFFER DAY**

No tasks. If the first week ran clean, rest — do not pull work forward. The
second week is the hard one.

### Tue Dec 29 — Join (6 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| ✅ H1 — `joinSession` via the RPC, all exceptions mapped | 6 | 3 h | **ME** |
| ✅ H2 — Join button: pending, optimistic, rollback | 6 | 3 h | **ME** |

**After H2: feedback page (5 h).** Moved here from Dec 27 and changed on Dec 29
from an external form to a page in the app. It has no day of its own, so it uses
buffer time.

| Task | Phase | Est. | Who |
|---|---|---|---|
| ✅ G3a — `feedback` table: submit-only access, cooldown in the DB | 8 | 2 h | **ME** |
| ✅ G3b — `/feedback` page, form, DB tests, fallback form link | 8 | 3 h | AI |

### Wed Dec 30 — Leave, freshness, host cancel (6 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| ✅ I1 — Leave action + confirm dialog | 6 | 2 h | **ME** |
| ✅ I2 — Refetch on focus **(realtime cut to POST-MVP)** | 6 | 2 h | AI |
| ✅ I3 — Host cancel, solo-host only **(cut #2: no remove-member)** | 6 | 2 h | **ME** |

### Thu Dec 31 — Verify, My Sessions, suspended page (5 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| ✅ J1 — Verify cancellation protection by direct API call | 6 | 1 h | **ME** |
| ✅ J2 — My Sessions **(cut #3: flat list, no upcoming/past split)**; then hide hosted + joined sessions from the feed | 6 | 2 h | AI |
| ✅ J3 — `/suspended` page | 8 | 2 h | AI |

**Milestone:** the full core loop — sign up → find → join → leave — is complete.

### Fri Jan 1 — AUTH-9 + mobile (6 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| ✅ K1 — Suspension guard in `proxy.ts`; suspensions end by themselves | 8 | 2 h | **ME** |
| ✅ K2 — Mobile pass at 375px | 10 | 2 h | AI |
| ✅ K3 — Tablet 768 + desktop 1280 | 10 | 2 h | AI |

### Sat Jan 2 — **BUFFER DAY**

This is the one that absorbs the join/leave week overrunning.

| Task | Phase | Est. | Who |
|---|---|---|---|
| ✅ Q1 — Choose the name and buy the domain (`studymeet.ca`) | 11 | 0.5 h | **ME** |
| ✅ Q2 — Resend, DNS records, custom SMTP in Supabase (pulled forward from Jan 3) | 11 | 1.5 h | **ME** |

### Sun Jan 3 – Mon Jan 4 — Sign-in codes (4 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| Q3 — Sign in with a 6-digit code instead of a magic link | 3 | 3 h | **ME** |
| Q4 — Test on real UofT inboxes, including a brand-new account | 11 | 1 h | **ME** |

**Why before the deploy:** Supabase's built-in email only reaches members of the
Supabase project, so no tester could sign in without Q2. L2 also needs the
domain. Q2 is already done (Jan 2), so these two days hold 4 h of work, and the
rest is free for anything running late.

### Tue Jan 5 — Production deploy prep (5 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| L1 — Secret audit | 11 | 1 h | **ME** |
| L2 — Vercel production env + build, connect the domain, cloud auth Site URL | 11 | 1.5 h | **ME** |
| L3 — Migrations applied to cloud Supabase, replay verified | 11 | 1.5 h | **ME** |
| L4 — Seed prod: UTM course catalog + `app_settings` | 11 | 1 h | **ME** |
| L5 — Roll back the local multi-user setup (`*.localhost`), once Q3 works | 11 | 5 min | **ME** |

### Wed Jan 6 — RLS verification (6 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| M1 — `npm run test:db` green against cloud, all 20 groups | 10 | 1 h | **ME** |
| M2 — Gender/course visibility matrix through the real UI | 10 | 3 h | **ME** |
| M3 — Admin leak check + suspension redirect check | 10 | 2 h | **ME** |

The M2 matrix, run as five logins rather than five SQL queries:

| Account | Open to all | Women only | Men only |
|---|---|---|---|
| `bob.male` | visible | hidden | visible |
| `carol.female` | visible | visible | hidden |
| `dana.female2` | visible | visible | hidden |
| `sam.prefernot` | visible | hidden | hidden |
| `alice.admin` | per own gender + admin surfaces | | |

For every "hidden" cell, also paste the session's `/sessions/[id]` URL directly
and confirm the access-denied page — not a 404, and not the session.

### Thu Jan 7 — **CATCH-UP DAY** (5.5 h unallocated)

Absorb anything that ran long. If nothing did, start POST-MVP item 1 on a branch
— but it does not merge before the freeze.

### Fri Jan 8 — **FEATURE FREEZE** + core QA (5 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| N1 — Full core-flow pass, all five accounts | 10 | 5 h | **ME** |

Sign up → emailed code → onboarding → feed → create → browse → join → leave →
solo-cancel, for each account. Log every defect. Fix only P0s today.

### Sat Jan 9 — Mobile QA + P0 fixes (5 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| O1 — Real-phone QA against the preview URL | 10 | 2.5 h | **ME** |
| O2 — Fix P0s from Jan 8–9 | 10 | 2.5 h | **ME** |

Test the emailed code on an actual phone: request it, read it in the
notification or the mail app, come back and type it in. Codes remove the old
different-browser failure. What is left to break is the email landing in junk, or
the page losing the code step while you are in the mail app.

### Sun Jan 10 — **SHIP** (3 h)

| Task | Phase | Est. | Who |
|---|---|---|---|
| P1 — Merge `dev` → `main`, confirm the Vercel deploy | 11 | 1 h | **ME** |
| P2 — Live smoke test with a genuinely fresh UTM account | 11 | 1.5 h | **ME** |
| P3 — Confirm Supabase backups; tag the release | 11 | 0.5 h | **ME** |

---

## 4. What is deliberately not in the MVP

### POST-MVP — Jan 11–30, during the testing window

1. **Host edits session details** (time, location, booking, spots, note) with
   email notification to joined members — PRD §3.5.1
2. **Host removes a member** — *cut #2*
3. **In-session chat** (Phase 7) — schema and grace-period RLS already exist; UI
   only
4. **Reporting UI, warnings, suspension workflow, appeals** (Phase 8)
5. **Realtime spot counts** via Supabase Realtime subscriptions
6. **Email notification worker** draining `outbound_notifications`. It can send
   through Resend (Q2), but shares its 100-a-day free limit with sign-in codes
7. **Remaining filters** — date range, location type, spots, gender override —
   *cut #1*
8. **My Sessions upcoming/past split** — *cut #3*
9. **Feed pagination / load-more** beyond the 50-row cap
10. **Admin console** (Phase 9) — `/admin/reports`, `/admin/appeals`,
    `/admin/settings`
11. Polish: empty-state illustrations, animations, skeletons, profile page
12. Uptime monitoring
13. **Share session button** on the session page: copy the link, or the phone's
    share menu. Only students who may see the session can open it; anyone else
    gets the access-denied page. It also needs sign-in to return people to the
    link they opened, because everyone lands on the feed today.

### LATER — after Jan 30

- `/admin/users` + the `admin_set_user_gender` RPC and its DB tests (PRD §3.7.1)
- The full Phase 10 checklist across PRD §3.1–§3.9, §6.2, §6.3
- Real UTM room-booking integration, file sharing, multi-campus (PRD §7)

### The trade-off you are accepting

Shipping without the reporting UI means that, for three weeks, the only abuse
path is: a tester reports a problem through the `G3` feedback page → you suspend the
account by SQL → the `K1` middleware guard locks them out. That is defensible
for roughly 20–40 classmates you can reach directly. **It stops being
defensible the moment the app is shared beyond channels you personally control.**
If you want to post it wider than your own course Discords before Phase 8 ships,
move item 4 up.

Gender enforcement, by contrast, is **not** deferred — it is enforced by
`sessions_select_policy`, `join_session()`, and
`enforce_host_gender_eligibility` at the database layer today, and `M2` verifies
it through the real UI before launch.

---

## 5. Jan 11–30 — the testing window

Budget: **10–20 hrs/week**, so roughly 30–60 h across the three weeks.

### Week 1 (Jan 11–17) — recruit, watch, fix

**Recruiting the first testers.** Aim for 15–25 people, not hundreds. The
constraint is not signups, it is *density*: two students in the same course at
the same time. A hundred users spread over eighty courses produces zero
sessions; twenty users across four large first-year courses produces real ones.

1. Pick 3–4 high-enrolment UTM courses you are actually in, and post only in
   those course Discords / group chats. Dense beats broad.
2. Post something concrete rather than a product pitch: *"I built a thing to
   find study partners for \<COURSE\>. I'm hosting a session Thursday 4pm in the
   library — join it and tell me what breaks."* Then actually host it.
3. Seed the first few sessions yourself so nobody lands on an empty feed. An
   empty feed on first visit is the one thing that guarantees they do not come
   back.
4. Ask every tester for one thing in return: the "Send feedback" link when
   anything is confusing.

**Collecting feedback.**

- The `feedback` table (`G3`) is the primary channel. Nothing notifies you of new
  rows, so read it daily in week 1. Check the fallback form too.
- Keep a running `docs/FEEDBACK.md` with one line per report: date, account,
  what they expected, what happened. Triage weekly into P0 / P1 / backlog.
- Watch Supabase logs and Vercel function logs daily for the first week —
  errors testers never bother reporting show up there first.
- Two numbers worth tracking by hand: **sessions created per week** and
  **sessions that reached 2+ members**. If the second is near zero, the problem
  is density or discovery, not features.

**Fix work.** Reserve the whole first week for P0s and friction from real use.
Do not start POST-MVP features in week 1.

### Weeks 2–3 (Jan 18–30) — POST-MVP, in this order

| Order | Item | Est. | Why here |
|---|---|---|---|
| 1 | Host edits session details + member notification | 6–8 h | The most-requested missing action; right now a host with a changed plan can only leave, which strands the group. |
| 2 | In-session chat (Phase 7) | 10–16 h | The clearest value-add once sessions actually fill. Schema and grace-period RLS already exist. |
| 3 | Reporting UI (`reports` insert + modal) | 6–8 h | Ship before widening past channels you control. |
| 4 | Email notification worker | 4–6 h | `outbound_notifications` rows are accumulating unsent from day one — joins, host transfers, removals. Nothing is lost, but nobody is being told. |
| 5 | Realtime spot counts | 3–4 h | Removes the "I clicked join and it was full" confusion. |
| 6 | Remaining filters + My Sessions split (cuts #1 and #3) | 4 h | Cheap; do them when feed volume makes them matter. |
| 7 | Host remove-member (cut #2) | 3 h | Only needed once there is a real incident. |
| 8 | Suspension/appeals UI + admin console (Phases 8–9) | 20–30 h | Required before any genuinely public launch. |
| 9 | Share session button | 2–3 h | Small, and helps sessions fill. Move it up if testers are already pasting links into group chats. |

Reassess the order at the end of week 1 against what testers actually hit. This
list is a prior, not a commitment — the point of a three-week testing window is
that real use outranks it.
