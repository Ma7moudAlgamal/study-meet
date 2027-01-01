/**
 * StudyMeet — Database Test Suite
 *
 * Covers database rules across product phases: RLS, triggers, RPCs,
 * constraints, and admin-configurable settings.
 *
 * Usage:
 *   npm run test:db
 */

import dotenv from "dotenv";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
// import { supabase } from "@/lib/supabase";

const localEnv = dotenv.config({ path: ".env.local", override: true });
if (localEnv.error) {
  throw new Error("Could not load .env.local for local Phase 2 tests.");
}

const LOCAL_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const localHostname = new URL(LOCAL_URL).hostname.replace(/^\[|\]$/g, "");
if (!["localhost", "127.0.0.1", "::1"].includes(localHostname)) {
  throw new Error("Phase 2 tests only run against a local Supabase URL.");
}

if (!ANON_KEY || !SERVICE_KEY) {
  console.error(
    "Missing env vars — check .env.local for NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY",
  );
  process.exit(1);
}

// Service-role client: bypasses RLS, used only for test setup/teardown and
// reading hidden state (e.g. confirming a trigger fired correctly).
const admin = createClient(LOCAL_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});


/** Course IDs — loaded from the configured Supabase database. */
let csc207: string;
let csc258: string;
let csc263: string;
let mat102: string;
let mat232: string;
let sta256: string;

async function getCourseId(code: string): Promise<string> {
  const { data, error } = await admin
    .from("courses")
    .select("id")
    .eq("course_code", code)
    .single();

  if (error || !data) {
    throw new Error(
      `Course not found: ${code}. ${error?.message ?? ""}`
    );
  }

  return data.id;
}

async function initializeCourseIds(): Promise<void> {
  [
    csc207,
    csc258,
    csc263,
    mat102,
    mat232,
    sta256,
  ] = await Promise.all([
    getCourseId("CSC207H5"),
    getCourseId("CSC258H5"),
    getCourseId("CSC263H5"),
    getCourseId("MAT102H5"),
    getCourseId("MAT232H5"),
    getCourseId("STA256H5"),
  ]);

  console.log("✓ Course IDs loaded successfully");
}

// ─── Test runner ────────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;
const failures: string[] = [];

function assert(condition: boolean, name: string, detail?: string) {
  if (condition) {
    console.log(`    ✓  ${name}`);
    passed++;
  } else {
    const msg = detail ? `${name}  →  ${detail}` : name;
    console.log(`    ✗  ${msg}`);
    failed++;
    failures.push(msg);
  }
}

function section(label: string) {
  console.log(`\n  ${label}`);
  console.log(`  ${"─".repeat(label.length)}`);
}

// ─── Helpers ────────────────────────────────────────────────────────────────

type UserHandle = { client: SupabaseClient; userId: string };

async function signInAs(
  email: string,
  password = "testpassword123",
): Promise<UserHandle> {
  // Temporary client just to authenticate — not used after this function.
  const temp = createClient(LOCAL_URL, ANON_KEY, {
    auth: { persistSession: false },
  });
  const { data, error } = await temp.auth.signInWithPassword({
    email,
    password,
  });
  if (error || !data.session) {
    throw new Error(
      `Sign-in failed for ${email}: ${error?.message ?? "no session"}`,
    );
  }
  // Create a permanent client locked to this user's JWT.
  const client = createClient(LOCAL_URL, ANON_KEY, {
    global: {
      headers: { Authorization: `Bearer ${data.session.access_token}` },
    },
    auth: { persistSession: false },
  });
  return { client, userId: data.user!.id };
}

// All sessions created during tests are tracked here so cleanup() can delete
// them at the end regardless of test outcomes.
const createdSessionIds: string[] = [];

// The study_sessions columns a student may read.
const SESSION_COLUMNS =
  "id, host_id, course_id, title, starts_at, ends_at, location, utm_booking_included, booking_building, spots_total, spots_remaining, gender_preference, note, status, created_at";

async function makeSession(
  asUser: UserHandle,
  overrides: Record<string, unknown> = {},
): Promise<{
  data: ({ id: string; starts_at: string } & Record<string, unknown>) | null;
  error: { message: string } | null;
}> {
  const base = {
    title: "Test study session",
    host_id: asUser.userId,
    course_id: csc207,
    starts_at: future(24),
    ends_at: future(26),
    location: "Library",
    spots_total: 3,
    gender_preference: "open_to_all",
  };
  const { data, error } = await asUser.client
    .from("study_sessions")
    .insert({ ...base, ...overrides })
    // Not select(): students can't read every column (see group 17).
    .select(SESSION_COLUMNS)
    .single();
  if (data?.id) createdSessionIds.push(data.id);
  return { data, error };
}

// Inserts a session directly via admin. The service role bypasses RLS only:
// every trigger still fires, so this can NOT create a session in the past
// (enforce_session_future rejects it for every role). Use it for state that
// RLS would block, e.g. a session the inserting user isn't allowed to host.
// Returns null on any error, without the message.
async function adminInsertSession(
  fields: Record<string, unknown>,
): Promise<string | null> {
  const { data, error } = await admin
    .from("study_sessions")
    .insert({ title: "Test study session", ...fields })
    .select("id")
    .single();
  if (error || !data) return null;
  createdSessionIds.push(data.id);
  return data.id;
}

async function cleanup() {
  if (createdSessionIds.length > 0) {
    const { error } = await admin
      .from("study_sessions")
      .delete()
      .in("id", createdSessionIds);
    assert(!error, "Test-created sessions are cleaned up", error?.message);
  }
}

const future = (hrs: number) =>
  new Date(Date.now() + hrs * 3_600_000).toISOString();
const past = (hrs: number) =>
  new Date(Date.now() - hrs * 3_600_000).toISOString();

function addCalendarMonths(date: Date, months: number): Date {
  const monthIndex = date.getUTCMonth() + months;
  const year = date.getUTCFullYear() + Math.floor(monthIndex / 12);
  const month = ((monthIndex % 12) + 12) % 12;
  const day = Math.min(
    date.getUTCDate(),
    new Date(Date.UTC(year, month + 1, 0)).getUTCDate(),
  );

  return new Date(
    Date.UTC(
      year,
      month,
      day,
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds(),
      date.getUTCMilliseconds(),
    ),
  );
}

// ─── Test groups ─────────────────────────────────────────────────────────────

/**
 * Group 1 — RLS: Gender + Course Visibility
 * PRD §3.3, §3.7, SEC-2, SEC-2b
 *
 * None of these use RPC — they're raw SELECT queries against study_sessions.
 * If a row comes back that shouldn't, RLS is broken.
 */
async function testRLSVisibility(u: Record<string, UserHandle>) {
  section("1 · RLS — Gender & Course Visibility");

  // Set up reference sessions via admin so we don't burn through
  // carol/bob's host cap during setup. Hosts must be gender-eligible:
  // enforce_host_gender_eligibility runs even for the service role.
  const womenId = await adminInsertSession({
    host_id: u.carol.userId,
    course_id: csc207,
    starts_at: future(100),
    ends_at: future(102),
    location: "Library",
    spots_total: 3,
    spots_remaining: 2,
    gender_preference: "women_only",
    status: "upcoming",
  });
  const menId = await adminInsertSession({
    host_id: u.bob.userId,
    course_id: csc207,
    starts_at: future(110),
    ends_at: future(112),
    location: "Library",
    spots_total: 3,
    spots_remaining: 2,
    gender_preference: "men_only",
    status: "upcoming",
  });
  // Session for CSC263 — dana is enrolled, others are not.
  const csc263Id = await adminInsertSession({
    host_id: u.dana.userId,
    course_id: csc263,
    starts_at: future(120),
    ends_at: future(122),
    location: "Library",
    spots_total: 3,
    spots_remaining: 2,
    gender_preference: "open_to_all",
    status: "upcoming",
  });

  // Fail loudly if setup broke — otherwise the `if (id)` guards below would
  // silently skip every visibility assertion and the suite would stay green.
  assert(!!womenId, "Setup: women_only reference session created (female host)");
  assert(!!menId, "Setup: men_only reference session created (male host)");
  assert(!!csc263Id, "Setup: CSC263 reference session created");

  // Male user cannot see women_only
  if (womenId) {
    const { data } = await u.bob.client
      .from("study_sessions")
      .select("id")
      .eq("id", womenId);
    assert(data?.length === 0, "Male user cannot see women_only session");
  }

  // PNS user cannot see women_only
  if (womenId) {
    const { data } = await u.sam.client
      .from("study_sessions")
      .select("id")
      .eq("id", womenId);
    assert(data?.length === 0, "PNS user cannot see women_only session");
  }

  // PNS user cannot see men_only
  if (menId) {
    const { data } = await u.sam.client
      .from("study_sessions")
      .select("id")
      .eq("id", menId);
    assert(data?.length === 0, "PNS user cannot see men_only session");
  }

  // Female user CAN see women_only (enrolled in CSC207)
  if (womenId) {
    const { data } = await u.carol.client
      .from("study_sessions")
      .select("id")
      .eq("id", womenId);
    assert(
      data?.length === 1,
      "Female user (enrolled in course) CAN see women_only session",
    );
  }

  // Male user CAN see men_only (enrolled in CSC207)
  if (menId) {
    const { data } = await u.bob.client
      .from("study_sessions")
      .select("id")
      .eq("id", menId);
    assert(
      data?.length === 1,
      "Male user (enrolled in course) CAN see men_only session",
    );
  }

  // User not enrolled in CSC263 cannot see that session
  if (csc263Id) {
    const { data: bobSees } = await u.bob.client
      .from("study_sessions")
      .select("id")
      .eq("id", csc263Id);
    const { data: carolSees } = await u.carol.client
      .from("study_sessions")
      .select("id")
      .eq("id", csc263Id);
    assert(
      bobSees?.length === 0,
      "User not enrolled in CSC263 cannot see its sessions (bob)",
    );
    assert(
      carolSees?.length === 0,
      "User not enrolled in CSC263 cannot see its sessions (carol)",
    );
  }

  // Dana IS enrolled in CSC263 and CAN see it
  if (csc263Id) {
    const { data } = await u.dana.client
      .from("study_sessions")
      .select("id")
      .eq("id", csc263Id);
    assert(
      data?.length === 1,
      "User enrolled in CSC263 CAN see its sessions (dana)",
    );
  }
}

/**
 * Group 2 — Session Creation Triggers
 * PRD §3.2, triggers: check_session_title_required,
 * check_session_starts_in_future, check_course_enrollment,
 * check_booking_fields_required, auto_add_host_to_members
 */
async function testSessionCreation(u: Record<string, UserHandle>) {
  section("2 · Session Creation Triggers");

  // Valid session
  const { data: valid, error: validErr } = await makeSession(u.bob, {
    starts_at: future(200),
    ends_at: future(202),
  });
  assert(!validErr && !!valid, "Valid session creates successfully");
  assert(valid?.title === "Test study session", "Session title is stored");

  if (valid) {
    const { data: membership } = await admin
      .from("session_members")
      .select()
      .eq("session_id", valid.id)
      .eq("user_id", u.bob.userId)
      .single();
    assert(
      !!membership,
      "Host auto-added to session_members (auto_add_host_to_members trigger)",
    );

    const { data: session } = await admin
      .from("study_sessions")
      .select("spots_total, spots_remaining")
      .eq("id", valid.id)
      .single();
    assert(
      session?.spots_remaining === session?.spots_total - 1,
      "spots_remaining = spots_total − 1 immediately after creation",
    );

    // Missing and blank titles are rejected at the database layer.
    const { error: missingTitleErr } = await makeSession(u.bob, {
      title: null,
      starts_at: future(205),
      ends_at: future(207),
    });
    assert(
      !!missingTitleErr?.message.includes("Session title is required."),
      "Missing session title rejected with a specific error",
    );

    const { error: blankTitleErr } = await makeSession(u.bob, {
      title: "   ",
      starts_at: future(208),
      ends_at: future(210),
    });
    assert(
      !!blankTitleErr?.message.includes("Session title is required."),
      "Whitespace-only session title rejected with a specific error",
    );
  }

  // Past start time
  const { error: pastErr } = await makeSession(u.bob, {
    starts_at: past(1),
    ends_at: past(0.5),
  });
  assert(
    !!pastErr,
    "Past start time rejected (check_session_starts_in_future)",
  );

  // Non-enrolled course (bob is not in CSC263)
  const { error: courseErr } = await makeSession(u.bob, {
    course_id: csc263,
    starts_at: future(210),
    ends_at: future(212),
  });
  assert(!!courseErr, "Non-enrolled course rejected (check_course_enrollment)");

  // spots_total below minimum
  const { error: tooFewErr } = await makeSession(u.bob, {
    spots_total: 1,
    starts_at: future(220),
    ends_at: future(222),
  });
  assert(!!tooFewErr, "spots_total = 1 rejected (CHECK constraint)");

  // UTM booking checked but fields missing
  const { error: bookingErr } = await makeSession(u.bob, {
    utm_booking_included: true,
    booking_name: null,
    booking_room: null,
    booking_building: null,
    starts_at: future(240),
    ends_at: future(242),
  });
  assert(
    !!bookingErr,
    "UTM booking without required fields rejected (check_booking_fields_required)",
  );

  // UTM booking with all fields present
  const { error: validBookingErr } = await makeSession(u.bob, {
    utm_booking_included: true,
    booking_name: "Study Room A",
    booking_room: "MN2130",
    booking_building: "Maanjiwe nendamowinan",
    starts_at: future(250),
    ends_at: future(252),
  });
  assert(!validBookingErr, "UTM booking with all required fields accepted");
}

/**
 * Group 2b — Admin-configurable session duration cap.
 * The duration is elapsed time, so crossing midnight does not reset the cap.
 */
async function testSessionLengthCap(u: Record<string, UserHandle>) {
  section("2b · Session Length Cap");

  const { data: settings, error: settingsError } = await admin
    .from("app_settings")
    .select("n_session_length_cap")
    .eq("id", 1)
    .single();

  if (settingsError || !settings) {
    assert(false, "Session length setting is available", settingsError?.message);
    return;
  }

  const originalCap = settings.n_session_length_cap;
  const { error: setCapError } = await admin
    .from("app_settings")
    .update({ n_session_length_cap: 5 })
    .eq("id", 1);
  assert(!setCapError, "Admin can configure the session length cap");

  if (setCapError) return;

  try {
    const exactStart = new Date(Date.now() + 270 * 3_600_000);
    const exactEnd = new Date(exactStart.getTime() + 5 * 3_600_000);
    const { data: exactLimit, error: exactLimitError } = await makeSession(
      u.bob,
      {
        starts_at: exactStart.toISOString(),
        ends_at: exactEnd.toISOString(),
      },
    );
    assert(
      !exactLimitError && !!exactLimit,
      "A session exactly at the 5-hour cap is accepted",
      exactLimitError?.message,
    );

    const overStart = new Date(Date.now() + 290 * 3_600_000);
    const overEnd = new Date(overStart.getTime() + 5 * 3_600_000 + 60_000);
    const { error: overLimitError } = await makeSession(u.bob, {
      starts_at: overStart.toISOString(),
      ends_at: overEnd.toISOString(),
    });
    assert(
      !!overLimitError?.message.includes(
        "Session duration cannot exceed 5 hours.",
      ),
      "A session longer than 5 hours is rejected with a specific error",
      overLimitError?.message,
    );

    const overnightStart = new Date();
    overnightStart.setUTCDate(overnightStart.getUTCDate() + 2);
    overnightStart.setUTCHours(22, 0, 0, 0);
    const overnightEnd = new Date(overnightStart.getTime() + 4 * 3_600_000);
    const { data: overnightSession, error: overnightError } = await makeSession(
      u.bob,
      {
        starts_at: overnightStart.toISOString(),
        ends_at: overnightEnd.toISOString(),
      },
    );
    assert(
      !overnightError && !!overnightSession,
      "A 10 p.m. to 2 a.m. next-day session is accepted",
      overnightError?.message,
    );

    if (exactLimit) {
      const { error: invalidUpdateError } = await u.bob.client
        .from("study_sessions")
        .update({ ends_at: overEnd.toISOString() })
        .eq("id", exactLimit.id);
      assert(
        !!invalidUpdateError?.message.includes(
          "Session duration cannot exceed 5 hours.",
        ),
        "Updating a session beyond the cap is rejected",
        invalidUpdateError?.message,
      );

      const { error: invalidStartUpdateError } = await u.bob.client
        .from("study_sessions")
        .update({
          starts_at: new Date(exactStart.getTime() - 60_000).toISOString(),
        })
        .eq("id", exactLimit.id);
      assert(
        !!invalidStartUpdateError?.message.includes(
          "Session duration cannot exceed 5 hours.",
        ),
        "Updating the start time beyond the cap is rejected",
        invalidStartUpdateError?.message,
      );
    }

    const sameTime = future(310);
    const { error: sameTimeError } = await makeSession(u.bob, {
      starts_at: sameTime,
      ends_at: sameTime,
    });
    assert(!!sameTimeError, "A zero-duration session is rejected");

    const { error: reversedTimeError } = await makeSession(u.bob, {
      starts_at: future(320),
      ends_at: future(319),
    });
    assert(!!reversedTimeError, "An end time before the start is rejected");

    const { error: invalidCapError } = await admin
      .from("app_settings")
      .update({ n_session_length_cap: 0 })
      .eq("id", 1);
    assert(
      !!invalidCapError,
      "The admin setting cannot be zero",
    );

    const { error: negativeCapError } = await admin
      .from("app_settings")
      .update({ n_session_length_cap: -1 })
      .eq("id", 1);
    assert(!!negativeCapError, "The admin setting cannot be negative");

    const { error: lowerCapError } = await admin
      .from("app_settings")
      .update({ n_session_length_cap: 3 })
      .eq("id", 1);
    assert(!lowerCapError, "Admin can lower the session length cap");

    if (!lowerCapError) {
      const lowerCapStart = new Date(Date.now() + 330 * 3_600_000);
      const lowerCapEnd = new Date(lowerCapStart.getTime() + 3 * 3_600_000 + 1);
      const { error: lowerCapInsertError } = await makeSession(u.bob, {
        starts_at: lowerCapStart.toISOString(),
        ends_at: lowerCapEnd.toISOString(),
      });
      assert(
        !!lowerCapInsertError?.message.includes(
          "Session duration cannot exceed 3 hours.",
        ),
        "The updated admin cap immediately governs session creation",
        lowerCapInsertError?.message,
      );
    }
  } finally {
    const { error: restoreError } = await admin
      .from("app_settings")
      .update({ n_session_length_cap: originalCap })
      .eq("id", 1);
    assert(!restoreError, "Original session length cap is restored");
  }
}

/**
 * Group 2c — Admin-configurable session booking window.
 * The database compares starts_at to NOW() plus calendar months.
 */
async function testSessionBookingWindow(u: Record<string, UserHandle>) {
  section("2c · Session Booking Window");

  const { data: settings, error: settingsError } = await admin
    .from("app_settings")
    .select("n_session_booking_window_months")
    .eq("id", 1)
    .single();

  if (settingsError || !settings) {
    assert(
      false,
      "Session booking-window setting is available",
      settingsError?.message,
    );
    return;
  }

  const originalWindow = settings.n_session_booking_window_months;
  const { error: setWindowError, data: configuredWindow } = await u.alice.client
    .from("app_settings")
    .update({ n_session_booking_window_months: 3 })
    .eq("id", 1)
    .select("n_session_booking_window_months");
  assert(
    !setWindowError && configuredWindow?.[0]?.n_session_booking_window_months === 3,
    "Admin can configure the booking window",
    setWindowError?.message,
  );

  if (setWindowError) return;

  try {
    const withinWindow = addCalendarMonths(new Date(), 2);
    const withinWindowEnd = new Date(withinWindow.getTime() + 60 * 60_000);
    const { data: acceptedSession, error: acceptedError } = await makeSession(
      u.bob,
      {
        starts_at: withinWindow.toISOString(),
        ends_at: withinWindowEnd.toISOString(),
      },
    );
    assert(
      !acceptedError && !!acceptedSession,
      "A session inside the configured three-month window is accepted",
      acceptedError?.message,
    );

    const atWindowBoundary = addCalendarMonths(new Date(), 3);
    const atWindowBoundaryEnd = new Date(
      atWindowBoundary.getTime() + 60 * 60_000,
    );
    const { data: boundarySession, error: boundaryError } = await makeSession(
      u.bob,
      {
        starts_at: atWindowBoundary.toISOString(),
        ends_at: atWindowBoundaryEnd.toISOString(),
      },
    );
    assert(
      !boundaryError && !!boundarySession,
      "A session at the three-calendar-month boundary is accepted",
      boundaryError?.message,
    );

    const beyondWindow = new Date(atWindowBoundary.getTime() + 60_000);
    const beyondWindowEnd = new Date(beyondWindow.getTime() + 60 * 60_000);
    const { error: beyondWindowError } = await makeSession(u.carol, {
      starts_at: beyondWindow.toISOString(),
      ends_at: beyondWindowEnd.toISOString(),
    });
    assert(
      !!beyondWindowError?.message.includes(
        "Session start time is outside the configured 3 month booking window.",
      ),
      "A session beyond the configured window is rejected with a specific error",
      beyondWindowError?.message,
    );

    if (acceptedSession) {
      const { error: invalidUpdateError } = await u.bob.client
        .from("study_sessions")
        .update({
          starts_at: beyondWindow.toISOString(),
          ends_at: beyondWindowEnd.toISOString(),
        })
        .eq("id", acceptedSession.id);
      assert(
        !!invalidUpdateError?.message.includes(
          "Session start time is outside the configured 3 month booking window.",
        ),
        "Updating a session beyond the booking window is rejected",
        invalidUpdateError?.message,
      );
    }

    const { error: invalidZeroWindowError } = await u.alice.client
      .from("app_settings")
      .update({ n_session_booking_window_months: 0 })
      .eq("id", 1);
    assert(!!invalidZeroWindowError, "Zero-month setting is rejected");

    const { error: invalidNegativeWindowError } = await u.alice.client
      .from("app_settings")
      .update({ n_session_booking_window_months: -1 })
      .eq("id", 1);
    assert(!!invalidNegativeWindowError, "Negative-month setting is rejected");

    const { error: invalidNullWindowError } = await u.alice.client
      .from("app_settings")
      .update({ n_session_booking_window_months: null })
      .eq("id", 1);
    assert(!!invalidNullWindowError, "Null booking-window setting is rejected");

    const { error: lowerWindowError } = await u.alice.client
      .from("app_settings")
      .update({ n_session_booking_window_months: 1 })
      .eq("id", 1);
    assert(!lowerWindowError, "Admin can lower the booking window");

    if (!lowerWindowError) {
      const reducedWindowBoundary = addCalendarMonths(new Date(), 1);
      const reducedWindowBoundaryEnd = new Date(
        reducedWindowBoundary.getTime() + 60 * 60_000,
      );
      const { data: reducedBoundarySession, error: reducedBoundaryError } =
        await makeSession(u.bob, {
          starts_at: reducedWindowBoundary.toISOString(),
          ends_at: reducedWindowBoundaryEnd.toISOString(),
        });
      assert(
        !reducedBoundaryError && !!reducedBoundarySession,
        "A session at the newly configured one-month boundary is accepted",
        reducedBoundaryError?.message,
      );

      const outsideReducedWindow = new Date(
        reducedWindowBoundary.getTime() + 60_000,
      );
      const outsideReducedWindowEnd = new Date(
        outsideReducedWindow.getTime() + 60 * 60_000,
      );
      const { error: reducedWindowError } = await makeSession(u.carol, {
        starts_at: outsideReducedWindow.toISOString(),
        ends_at: outsideReducedWindowEnd.toISOString(),
      });
      assert(
        !!reducedWindowError?.message.includes(
          "Session start time is outside the configured 1 month booking window.",
        ),
        "The updated booking window immediately governs new sessions",
        reducedWindowError?.message,
      );
    }

    if (acceptedSession) {
      const { data: existingSession, error: existingSessionError } = await admin
        .from("study_sessions")
        .select("starts_at")
        .eq("id", acceptedSession.id)
        .single();
      assert(
        !existingSessionError &&
          Date.parse(existingSession?.starts_at ?? "") ===
            Date.parse(acceptedSession.starts_at),
        "Changing the booking window does not alter existing sessions",
        existingSessionError?.message,
      );
    }

    const { data: nonAdminBefore } = await admin
      .from("app_settings")
      .select("n_session_booking_window_months")
      .eq("id", 1)
      .single();
    const { error: nonAdminUpdateError, data: nonAdminUpdate } = await u.bob.client
      .from("app_settings")
      .update({ n_session_booking_window_months: 12 })
      .eq("id", 1)
      .select("n_session_booking_window_months");
    const { data: nonAdminAfter } = await admin
      .from("app_settings")
      .select("n_session_booking_window_months")
      .eq("id", 1)
      .single();
    assert(
      !!nonAdminBefore &&
        !!nonAdminAfter &&
        !nonAdminUpdateError &&
        nonAdminUpdate?.length === 0 &&
        nonAdminBefore.n_session_booking_window_months ===
          nonAdminAfter?.n_session_booking_window_months,
      "Non-admin cannot change the booking-window setting",
      nonAdminUpdateError?.message,
    );
  } finally {
    const { error: restoreError } = await admin
      .from("app_settings")
      .update({ n_session_booking_window_months: originalWindow })
      .eq("id", 1);
    assert(!restoreError, "Original booking window is restored");
  }
}

/**
 * Group 2d — Admin-configurable maximum spots per session.
 */
async function testSessionTotalSpotsCap(u: Record<string, UserHandle>) {
  section("2d · Session Total Spots Cap");

  const { data: settings, error: settingsError } = await admin
    .from("app_settings")
    .select("n_session_total_stops_cap")
    .eq("id", 1)
    .single();

  if (settingsError || !settings) {
    assert(
      false,
      "Session total-spots setting is available",
      settingsError?.message,
    );
    return;
  }

  const originalCap = settings.n_session_total_stops_cap;
  const { error: setCapError, data: configuredCap } = await u.alice.client
    .from("app_settings")
    .update({ n_session_total_stops_cap: 8 })
    .eq("id", 1)
    .select("n_session_total_stops_cap");
  assert(
    !setCapError && configuredCap?.[0]?.n_session_total_stops_cap === 8,
    "Admin can configure the session total-spots cap",
    setCapError?.message,
  );

  if (setCapError) return;

  try {
    if (configuredCap?.[0]?.n_session_total_stops_cap !== 8) return;

    const { data: atCap, error: atCapError } = await makeSession(u.bob, {
      spots_total: 8,
      starts_at: future(560),
      ends_at: future(562),
    });
    assert(
      !atCapError && !!atCap,
      "An eight-spot session is accepted at the configured cap",
      atCapError?.message,
    );

    if (atCap) {
      const { data: createdSession } = await admin
        .from("study_sessions")
        .select("spots_remaining")
        .eq("id", atCap.id)
        .single();
      assert(
        createdSession?.spots_remaining === 7,
        "Eight-spot session starts with seven spots remaining after adding the host",
      );

      const { error: overCapUpdateError } = await u.bob.client
        .from("study_sessions")
        .update({ spots_total: 9 })
        .eq("id", atCap.id);
      assert(
        !!overCapUpdateError?.message.includes(
          "Session total spots cannot exceed 8.",
        ),
        "Updating a session above the configured cap is rejected",
        overCapUpdateError?.message,
      );
    }

    const { error: overCapError } = await makeSession(u.bob, {
      spots_total: 9,
      starts_at: future(570),
      ends_at: future(572),
    });
    assert(
      !!overCapError?.message.includes(
        "Session total spots cannot exceed 8.",
      ),
      "A session above the configured cap is rejected",
      overCapError?.message,
    );

    const { error: serviceRoleOverCapError } = await admin
      .from("study_sessions")
      .insert({
        title: "Test study session",
        host_id: u.bob.userId,
        course_id: csc207,
        starts_at: future(580),
        ends_at: future(582),
        location: "Library",
        spots_total: 9,
        gender_preference: "open_to_all",
      });
    assert(
      !!serviceRoleOverCapError?.message.includes(
        "Session total spots cannot exceed 8.",
      ),
      "Database trigger enforces the cap when RLS is bypassed",
      serviceRoleOverCapError?.message,
    );

    const { error: tooLowError } = await u.alice.client
      .from("app_settings")
      .update({ n_session_total_stops_cap: 1 })
      .eq("id", 1);
    assert(!!tooLowError, "Cap below the two-spot session minimum is rejected");

    const { error: nullCapError } = await u.alice.client
      .from("app_settings")
      .update({ n_session_total_stops_cap: null })
      .eq("id", 1);
    assert(!!nullCapError, "Null session total-spots cap is rejected");

    const { error: lowerCapError, data: lowerCap } = await u.alice.client
      .from("app_settings")
      .update({ n_session_total_stops_cap: 4 })
      .eq("id", 1)
      .select("n_session_total_stops_cap");
    assert(
      !lowerCapError && lowerCap?.[0]?.n_session_total_stops_cap === 4,
      "Admin can lower the session total-spots cap",
      lowerCapError?.message,
    );

    if (!lowerCapError && lowerCap?.[0]?.n_session_total_stops_cap === 4) {
      const { error: reducedCapError } = await makeSession(u.bob, {
        spots_total: 5,
        starts_at: future(590),
        ends_at: future(592),
      });
      assert(
        !!reducedCapError?.message.includes(
          "Session total spots cannot exceed 4.",
        ),
        "Lowering the cap immediately rejects sessions above the new value",
        reducedCapError?.message,
      );
    }

    const { data: capBeforeNonAdminUpdate } = await admin
      .from("app_settings")
      .select("n_session_total_stops_cap")
      .eq("id", 1)
      .single();
    const { error: nonAdminUpdateError, data: nonAdminUpdate } =
      await u.bob.client
        .from("app_settings")
        .update({ n_session_total_stops_cap: 4 })
        .eq("id", 1)
        .select("n_session_total_stops_cap");
    const { data: capAfterNonAdminUpdate } = await admin
      .from("app_settings")
      .select("n_session_total_stops_cap")
      .eq("id", 1)
      .single();
    assert(
      capBeforeNonAdminUpdate?.n_session_total_stops_cap === 4 &&
        capAfterNonAdminUpdate?.n_session_total_stops_cap === 4 &&
        !nonAdminUpdateError &&
        nonAdminUpdate?.length === 0,
      "Non-admin cannot change the session total-spots cap",
      nonAdminUpdateError?.message,
    );
  } finally {
    const { error: restoreError } = await admin
      .from("app_settings")
      .update({ n_session_total_stops_cap: originalCap })
      .eq("id", 1);
    assert(!restoreError, "Original session total-spots cap is restored");
  }
}

/**
 * Group 3 — Host Cap
 * PRD SESSION-CAP-1, enforce_host_cap_limit trigger
 * Default n_host_cap = 2.
 */
async function testHostCap(u: Record<string, UserHandle>) {
  section("3 · Host Cap (n_host_cap = 2)");

  // Explicitly set cap to 2 for this test, isolated from the global 99.
  // Sam has 0 hosted sessions at this point — safe to use.
  await admin.from("app_settings").update({ n_host_cap: 2 }).eq("id", 1);

  // Sam starts with 0 hosted sessions — safe to use here without
  // worrying about prior test pollution.
  const s1 = await makeSession(u.sam, {
    course_id: csc207,
    starts_at: future(300),
    ends_at: future(302),
  });
  const s2 = await makeSession(u.sam, {
    course_id: sta256,
    starts_at: future(310),
    ends_at: future(312),
  });
  assert(!s1.error, "1st hosted session accepted (under cap)");
  assert(!s2.error, "2nd hosted session accepted (at cap)");

  const s3 = await makeSession(u.sam, {
    course_id: csc207,
    starts_at: future(320),
    ends_at: future(322),
  });
  assert(!!s3.error, "3rd hosted session rejected (enforce_host_cap_limit)");

  // Restore so subsequent groups aren't blocked.
  await admin.from("app_settings").update({ n_host_cap: 99 }).eq("id", 1);
}

/**
 * Group 4 — Schedule Overlap
 * PRD SESSION-OVERLAP, enforce_create_session_constraints trigger
 */
async function testScheduleOverlap(u: Record<string, UserHandle>) {
  section("4 · Schedule Overlap");

  // Dana creates a base session 400–402 hrs from now.
  const base = await makeSession(u.dana, {
    course_id: csc263,
    starts_at: future(400),
    ends_at: future(402),
  });
  assert(!base.error, "Base session created");

  // Overlapping window (401–403) rejected.
  const overlap = await makeSession(u.dana, {
    course_id: mat232,
    starts_at: future(401),
    ends_at: future(403),
  });
  assert(!!overlap.error, "Overlapping session creation rejected");

  // Non-overlapping window (403–405) accepted.
  const noOverlap = await makeSession(u.dana, {
    course_id: mat232,
    starts_at: future(403),
    ends_at: future(405),
  });
  assert(!noOverlap.error, "Non-overlapping session creation accepted");
}

/**
 * Group 5 — join_session RPC: Eligibility & Capacity
 * PRD §3.4, §5.3 — all checks inside the SECURITY DEFINER function.
 * §6.2a: Eligibility checks under direct API calls.
 */
async function testJoinSession(u: Record<string, UserHandle>) {
  section("5 · join_session RPC — Eligibility & Capacity");

  // Bob creates a 2-spot open session (CSC207 — bob, carol, sam all enrolled).
  const { data: openSession } = await makeSession(u.bob, {
    spots_total: 2,
    gender_preference: "open_to_all",
    starts_at: future(500),
    ends_at: future(502),
  });

  if (openSession) {
    // Carol can join (female, enrolled in CSC207)
    const { error: joinOk } = await u.carol.client.rpc("join_session", {
      p_session_id: openSession.id,
    });
    assert(!joinOk, "Eligible user joins open session");

    // Verify spots decremented and status flipped to full
    const { data: s } = await admin
      .from("study_sessions")
      .select("spots_remaining, status")
      .eq("id", openSession.id)
      .single();
    assert(
      s?.spots_remaining === 0,
      "spots_remaining = 0 after last spot taken",
    );
    assert(s?.status === "full", "Status becomes 'full' at capacity");

    // Duplicate join rejected. Carol's own join filled the session, so this also
    // checks that she's told she's a member rather than that it's full.
    const { error: dupErr } = await u.carol.client.rpc("join_session", {
      p_session_id: openSession.id,
    });
    assert(
      !!dupErr?.message.includes("already a member"),
      "Duplicate join of a full session says already a member",
      dupErr?.message ?? "join succeeded",
    );

    // Session is full — sam can't join even though eligible
    const { error: fullErr } = await u.sam.client.rpc("join_session", {
      p_session_id: openSession.id,
    });
    assert(
      !!fullErr?.message.includes("Session is full"),
      "Join rejected when session is full",
      fullErr?.message ?? "join succeeded",
    );

    // Same check once the session has started. enforce_session_future blocks
    // moving starts_at into the past, so change the status instead.
    const { error: startErr } = await admin
      .from("study_sessions")
      .update({ status: "ongoing" })
      .eq("id", openSession.id);
    assert(!startErr, "Setup: session marked as ongoing", startErr?.message);

    const { error: startedDupErr } = await u.carol.client.rpc("join_session", {
      p_session_id: openSession.id,
    });
    assert(
      !!startedDupErr?.message.includes("already a member"),
      "Duplicate join of a started session says already a member",
      startedDupErr?.message ?? "join succeeded",
    );

    const { error: startedErr } = await u.sam.client.rpc("join_session", {
      p_session_id: openSession.id,
    });
    assert(
      !!startedErr?.message.includes("Session is not active"),
      "Non-member cannot join a started session",
      startedErr?.message ?? "join succeeded",
    );
  }

  // Carol (female) hosts a women_only session for CSC207. A male host is no
  // longer allowed (enforce_host_gender_eligibility) — and before that rule
  // existed, a male-hosted women_only row was hidden from its own host by RLS,
  // so `.select()` returned null and this block was silently skipped.
  const { data: womenSession, error: womenSessionErr } = await makeSession(
    u.carol,
    {
      spots_total: 3,
      gender_preference: "women_only",
      starts_at: future(510),
      ends_at: future(512),
    },
  );
  assert(
    !womenSessionErr && !!womenSession,
    "Setup: female host creates women_only session",
    womenSessionErr?.message,
  );
  if (womenSession) {
    const { error: samErr } = await u.sam.client.rpc("join_session", {
      p_session_id: womenSession.id,
    });
    assert(
      !!samErr,
      "PNS user rejected from women_only session (join_session gender check)",
    );

    // Carol is the host and the only female enrolled in CSC207, so enroll
    // dana temporarily to test a second female joining.
    const { error: enrollErr } = await admin
      .from("user_courses")
      .insert({ user_id: u.dana.userId, course_id: csc207 });
    assert(!enrollErr, "Setup: dana temporarily enrolled in CSC207", enrollErr?.message);
    try {
      const { error: danaJoinErr } = await u.dana.client.rpc("join_session", {
        p_session_id: womenSession.id,
      });
      assert(
        !danaJoinErr,
        "Female user accepted into women_only session",
        danaJoinErr?.message,
      );
    } finally {
      // Unenroll (fires handle_course_unenrollment, removing her from the
      // session) so later groups still see dana as not enrolled in CSC207.
      await admin
        .from("user_courses")
        .delete()
        .eq("user_id", u.dana.userId)
        .eq("course_id", csc207);
    }
  }

  // Bob creates a men_only session for CSC207.
  const { data: menSession, error: menSessionErr } = await makeSession(u.bob, {
    spots_total: 3,
    gender_preference: "men_only",
    starts_at: future(520),
    ends_at: future(522),
  });
  assert(
    !menSessionErr && !!menSession,
    "Setup: male host creates men_only session",
    menSessionErr?.message,
  );
  if (menSession) {
    const { error: carolErr } = await u.carol.client.rpc("join_session", {
      p_session_id: menSession.id,
    });
    assert(!!carolErr, "Female user rejected from men_only session");

    const { error: samErr } = await u.sam.client.rpc("join_session", {
      p_session_id: menSession.id,
    });
    assert(!!samErr, "PNS user rejected from men_only session");
  }

  // Course enrollment: dana is NOT enrolled in CSC207.
  const { data: courseSession } = await makeSession(u.bob, {
    spots_total: 3,
    starts_at: future(530),
    ends_at: future(532),
  });
  if (courseSession) {
    const { error: danaErr } = await u.dana.client.rpc("join_session", {
      p_session_id: courseSession.id,
    });
    assert(
      !!danaErr,
      "User not enrolled in course cannot join (join_session course check)",
    );
  }

  // Schedule overlap: sam joins a session 540–542, then tries to join one at 541–543.
  const { data: samBase } = await makeSession(u.bob, {
    spots_total: 3,
    course_id: csc207,
    starts_at: future(540),
    ends_at: future(542),
  });
  const { data: samOverlap } = await makeSession(u.alice, {
    spots_total: 3,
    course_id: csc207,
    starts_at: future(541),
    ends_at: future(543),
  });
  if (samBase && samOverlap) {
    await u.sam.client.rpc("join_session", { p_session_id: samBase.id });
    const { error: overlapErr } = await u.sam.client.rpc("join_session", {
      p_session_id: samOverlap.id,
    });
    assert(!!overlapErr, "join_session rejects schedule overlap");
  }
}

/**
 * Group 6 — Race Condition: Concurrent Joins
 * PRD §6.2a — "exactly one succeeds, spots_remaining never goes negative"
 * join_session uses SELECT ... FOR UPDATE to serialize concurrent requests.
 */
async function testConcurrentJoins(u: Record<string, UserHandle>) {
  section("6 · Race Condition — Concurrent Joins (§6.2a)");

  // 2-spot session: host takes 1, exactly 1 spot left.
  // carol and sam both try to grab it at the same time.
  const { data: raceSession } = await makeSession(u.bob, {
    spots_total: 2,
    course_id: csc207,
    starts_at: future(600),
    ends_at: future(602),
  });

  if (raceSession) {
    const [r1, r2] = await Promise.allSettled([
      u.carol.client.rpc("join_session", { p_session_id: raceSession.id }),
      u.sam.client.rpc("join_session", { p_session_id: raceSession.id }),
    ]);

    const results = [r1, r2];
    const successes = results.filter(
      (result) =>
        result.status === "fulfilled" && result.value.error === null,
    );
    const rejections = results.filter(
      (result) =>
        result.status === "rejected" ||
        (result.status === "fulfilled" && result.value.error !== null),
    );

    assert(
      successes.length === 1,
      `Exactly 1 concurrent join succeeds (got ${successes.length})`,
    );
    assert(
      rejections.length === 1,
      `Exactly 1 concurrent join is rejected (got ${rejections.length})`,
    );

    const { data: s } = await admin
      .from("study_sessions")
      .select("spots_remaining")
      .eq("id", raceSession.id)
      .single();
    assert(
      s?.spots_remaining === 0,
      "spots_remaining = 0 (never went negative)",
    );
    assert((s?.spots_remaining ?? -1) >= 0, "spots_remaining is non-negative");
  }
}

/**
 * Group 7 — Member Departure: Spot Restore, Succession & Deletion
 * PRD §3.5.2, §3.5.4, handle_session_member_departure trigger.
 * §6.2a: Host departure and succession, including all-members-left case.
 */
async function testMemberDeparture(u: Record<string, UserHandle>) {
  section("7 · Member Departure — Succession & Session Deletion (§6.2a)");

  // ── 7a: Leaving restores spot and reverts full → upcoming ──
  // 2-spot session: bob hosts (1 spot left), carol joins (0 spots, full).
  const { data: spotSession } = await makeSession(u.bob, {
    spots_total: 2,
    course_id: csc207,
    starts_at: future(700),
    ends_at: future(702),
  });
  if (spotSession) {
    await u.carol.client.rpc("join_session", { p_session_id: spotSession.id });

    const { data: beforeLeave } = await admin
      .from("study_sessions")
      .select("spots_remaining, status")
      .eq("id", spotSession.id)
      .single();
    assert(
      beforeLeave?.status === "full",
      "Session is 'full' after both spots taken",
    );

    // Carol leaves.
    await admin
      .from("session_members")
      .delete()
      .eq("session_id", spotSession.id)
      .eq("user_id", u.carol.userId);

    const { data: afterLeave } = await admin
      .from("study_sessions")
      .select("spots_remaining, status")
      .eq("id", spotSession.id)
      .single();
    assert(
      afterLeave?.spots_remaining === 1,
      "spots_remaining restored to 1 after member leaves",
    );
    assert(
      afterLeave?.status === "upcoming",
      "Status reverts to 'upcoming' when spot opens",
    );
  }

  // ── 7b: Host succession ──
  // Bob hosts, carol joins first, sam joins second.
  // Bob leaves → carol (earliest joined_at) should become host.
  const { data: successionSession } = await makeSession(u.bob, {
    spots_total: 3,
    course_id: csc207,
    starts_at: future(710),
    ends_at: future(712),
  });
  if (successionSession) {
    await u.carol.client.rpc("join_session", {
      p_session_id: successionSession.id,
    });
    // Small delay so joined_at timestamps are distinct.
    await new Promise((r) => setTimeout(r, 50));
    await u.sam.client.rpc("join_session", {
      p_session_id: successionSession.id,
    });

    // Bob (host) leaves.
    await admin
      .from("session_members")
      .delete()
      .eq("session_id", successionSession.id)
      .eq("user_id", u.bob.userId);

    const { data: after } = await admin
      .from("study_sessions")
      .select("host_id")
      .eq("id", successionSession.id)
      .single();

    assert(
      after?.host_id === u.carol.userId,
      "Host transferred to earliest-joined remaining member (carol)",
    );
    assert(
      after?.host_id !== u.bob.userId,
      "Original host is no longer host_id",
    );

    // Former host tries to edit — RLS silently updates 0 rows, not an error.
    // Verify the value didn't actually change instead.
    await u.bob.client
      .from("study_sessions")
      .update({ note: "injected by former host" })
      .eq("id", successionSession.id);

    const { data: sessionAfterEdit } = await admin
      .from("study_sessions")
      .select("note, host_id")
      .eq("id", successionSession.id)
      .single();

    assert(
      sessionAfterEdit?.note !== "injected by former host",
      "Former host cannot edit session (sessions_update_policy — value unchanged)",
    );
  }

  // ── 7c: Session deleted when last member leaves ──
  const { data: soloSession } = await makeSession(u.bob, {
    spots_total: 2,
    course_id: csc207,
    starts_at: future(720),
    ends_at: future(722),
  });
  if (soloSession) {
    // Bob is the only member — remove him.
    await admin
      .from("session_members")
      .delete()
      .eq("session_id", soloSession.id)
      .eq("user_id", u.bob.userId);

    const { data: gone } = await admin
      .from("study_sessions")
      .select("id")
      .eq("id", soloSession.id);
    assert(
      !gone || gone.length === 0,
      "Session row deleted when last member leaves (§3.5.4)",
    );

    // Remove from tracking since it's already gone.
    const idx = createdSessionIds.indexOf(soloSession.id);
    if (idx >= 0) createdSessionIds.splice(idx, 1);
  }

  // ── 7d: Host and the only other member leave at the same moment ──
  // Without the row lock in handle_session_member_departure(), the member's
  // trigger can still see the old host and skip deleting the empty session. The
  // requests don't always overlap that closely, hence several rounds.
  const LEAVE_ROUNDS = 15;
  const raceIds: string[] = [];
  let setupFailures = 0;
  let leaveErrors = 0;
  for (let i = 0; i < LEAVE_ROUNDS; i++) {
    const { data: raceSession } = await makeSession(u.bob, {
      spots_total: 3,
      course_id: csc207,
      starts_at: future(765 + i * 2),
      ends_at: future(766 + i * 2),
    });
    if (!raceSession) {
      setupFailures++;
      continue;
    }
    const { error: joinError } = await u.carol.client.rpc("join_session", {
      p_session_id: raceSession.id,
    });
    if (joinError) {
      setupFailures++;
      continue;
    }
    raceIds.push(raceSession.id);

    const results = await Promise.all(
      [u.bob, u.carol].map((user) =>
        user.client
          .from("session_members")
          .delete()
          .eq("session_id", raceSession.id)
          .eq("user_id", user.userId),
      ),
    );
    leaveErrors += results.filter((result) => result.error).length;
  }
  assert(setupFailures === 0, "Setup: every simultaneous-leave session is ready");
  assert(leaveErrors === 0, "Host and member can leave at the same moment");

  const { data: leftovers, error: leftoversError } = await admin
    .from("study_sessions")
    .select("id")
    .in("id", raceIds);
  assert(
    !leftoversError && leftovers?.length === 0,
    "No empty session is left behind when both leave at once",
    `${leftovers?.length} of ${raceIds.length} left behind`,
  );
}

/**
 * Group 8 — Cancellation Protection
 * PRD §3.5.3, enforce_cancellation_protection trigger.
 * §6.2a: "Cancellation rejected once accepted members > 1."
 */
async function testCancellationProtection(u: Record<string, UserHandle>) {
  section("8 · Cancellation Protection (§6.2a)");

  // Solo host can cancel their own session.
  const { data: solo } = await makeSession(u.alice, {
    course_id: csc207,
    starts_at: future(800),
    ends_at: future(802),
  });
  if (solo) {
    const { error } = await u.alice.client
      .from("study_sessions")
      .update({ status: "cancelled" })
      .eq("id", solo.id);
    assert(!error, "Host can cancel session while sole member");
  }

  // Group session: host cannot cancel once a 2nd member has joined.
  const { data: group } = await makeSession(u.alice, {
    spots_total: 3,
    course_id: csc207,
    starts_at: future(810),
    ends_at: future(812),
  });
  if (group) {
    await u.carol.client.rpc("join_session", { p_session_id: group.id });

    // Via user client (application layer)
    const { error: userErr } = await u.alice.client
      .from("study_sessions")
      .update({ status: "cancelled" })
      .eq("id", group.id);
    assert(!!userErr, "Direct cancel with 2+ members rejected (user client)");

    // Via admin/service-role (bypasses RLS but trigger still fires)
    const { error: adminErr } = await admin
      .from("study_sessions")
      .update({ status: "cancelled" })
      .eq("id", group.id);
    assert(
      !!adminErr,
      "Direct cancel with 2+ members rejected even via direct API call (trigger)",
    );
  }
}

/**
 * Group 9 — Suspension Enforcement
 * PRD §3.9, §3.9.2, handle_new_suspension trigger, one-pending-appeal index.
 * §6.2a: "Suspension effects — create/join/chat blocked."
 */
async function testSuspension(u: Record<string, UserHandle>) {
  section("9 · Suspension — Cascade, Enforcement & Appeal (§6.2a)");

  // Create an active session for carol before she's suspended.
  const { data: carolSession } = await makeSession(u.carol, {
    course_id: csc207,
    starts_at: future(900),
    ends_at: future(902),
  });

  // Suspend carol via admin.
  const { error: suspendErr } = await admin.from("suspensions").insert({
    user_id: u.carol.userId,
    admin_id: u.alice.userId,
    severity: "standard",
    reason: "Phase 2 test suspension",
    ends_at: future(24 * 7), // 1 week
  });
  assert(!suspendErr, "Admin can insert a suspension");

  // Trigger should have set is_suspended = true.
  const { data: carolUser } = await admin
    .from("users")
    .select("is_suspended")
    .eq("id", u.carol.userId)
    .single();
  assert(
    carolUser?.is_suspended === true,
    "handle_new_suspension sets is_suspended = true",
  );

  // The suspended user cannot lift their own suspension by writing to their
  // users row (column-level UPDATE grant excludes is_suspended/suspended_until).
  const { error: selfUnsuspendErr } = await u.carol.client
    .from("users")
    .update({ is_suspended: false, suspended_until: null })
    .eq("id", u.carol.userId);
  const { data: carolStillSuspended } = await admin
    .from("users")
    .select("is_suspended")
    .eq("id", u.carol.userId)
    .single();
  assert(
    selfUnsuspendErr?.code === "42501" &&
      carolStillSuspended?.is_suspended === true,
    "Suspended user cannot clear their own is_suspended",
    selfUnsuspendErr
      ? `is_suspended now ${carolStillSuspended?.is_suspended}`
      : "update was accepted",
  );

  // Carol should have been removed from her active session.
  if (carolSession) {
    const { data: membership } = await admin
      .from("session_members")
      .select()
      .eq("session_id", carolSession.id)
      .eq("user_id", u.carol.userId);
    assert(
      !membership || membership.length === 0,
      "Suspended user removed from active sessions (cascade)",
    );
  }

  // Suspended carol cannot join a new session.
  const { data: joinTarget } = await makeSession(u.bob, {
    spots_total: 3,
    course_id: csc207,
    starts_at: future(910),
    ends_at: future(912),
  });
  if (joinTarget) {
    const { error: joinErr } = await u.carol.client.rpc("join_session", {
      p_session_id: joinTarget.id,
    });
    assert(
      !!joinErr,
      "Suspended user cannot join a session (join_session suspension gate)",
    );
  }

  // Suspended carol cannot create a session (RLS INSERT policy).
  const { error: createErr } = await makeSession(u.carol, {
    course_id: csc207,
    starts_at: future(920),
    ends_at: future(922),
  });
  assert(
    !!createErr,
    "Suspended user cannot create a session (sessions_insert_policy)",
  );

  // Suspended carol cannot send a chat message.
  // We need a session she has (or had) membership in — use joinTarget with admin.
  if (joinTarget) {
    await admin
      .from("session_members")
      .insert({ session_id: joinTarget.id, user_id: u.carol.userId });
    const { error: msgErr } = await u.carol.client.from("messages").insert({
      session_id: joinTarget.id,
      sender_id: u.carol.userId,
      content: "test message",
    });
    assert(
      !!msgErr,
      "Suspended user cannot send a message (messages_insert_policy)",
    );
    // Clean up the manually-inserted membership.
    await admin
      .from("session_members")
      .delete()
      .eq("session_id", joinTarget.id)
      .eq("user_id", u.carol.userId);
  }

  // ── Appeals ──
  const { data: suspension } = await admin
    .from("suspensions")
    .select("id")
    .eq("user_id", u.carol.userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (suspension) {
    // Carol submits an appeal.
    const { error: appealErr } = await u.carol.client
      .from("suspension_appeals")
      .insert({
        user_id: u.carol.userId,
        suspension_id: suspension.id,
        appeal_text: "This was a misunderstanding.",
      });
    assert(!appealErr, "Suspended user can submit an appeal");

    // Cannot submit a second pending appeal for the same suspension.
    const { error: dupErr } = await u.carol.client
      .from("suspension_appeals")
      .insert({
        user_id: u.carol.userId,
        suspension_id: suspension.id,
        appeal_text: "Trying again.",
      });
    assert(
      !!dupErr,
      "Second pending appeal for same suspension rejected (partial unique index)",
    );

    // Admin grants the appeal → is_suspended should clear.
    const { data: appeal } = await admin
      .from("suspension_appeals")
      .select("id")
      .eq("suspension_id", suspension.id)
      .single();

    if (appeal) {
      await admin
        .from("suspension_appeals")
        .update({
          status: "granted",
          resolved_by: u.alice.userId,
          resolved_at: new Date().toISOString(),
        })
        .eq("id", appeal.id);

      const { data: carolAfter } = await admin
        .from("users")
        .select("is_suspended, suspended_until")
        .eq("id", u.carol.userId)
        .single();
      assert(
        carolAfter?.is_suspended === false,
        "Granted appeal clears is_suspended",
      );
      assert(
        carolAfter?.suspended_until === null,
        "Granted appeal clears suspended_until",
      );
    }
  }
}

/**
 * Group 10 — Admin Access Control
 * PRD SEC-6, SEC-8, RLS policies on app_settings / audit_log /
 * warnings / suspensions / outbound_notifications.
 */
async function testAdminAccess(u: Record<string, UserHandle>) {
  section("10 · Admin Access Control");

  // Non-admin cannot write to app_settings.
  // RLS UPDATE with a blocking USING clause returns 0 rows affected, not an
  // error — so verify the value wasn't actually changed rather than expecting
  // an error object.
  await u.bob.client
    .from("app_settings")
    .update({ n_host_cap: 98 })
    .eq("id", 1);
  const { data: settingsCheck } = await admin
    .from("app_settings")
    .select("n_host_cap")
    .eq("id", 1)
    .single();
  assert(
    settingsCheck?.n_host_cap !== 98,
    "Non-admin cannot write to app_settings (value unchanged after attempt)",
  );

  // Admin CAN write to app_settings.
  const { error: adminSettingsErr } = await u.alice.client
    .from("app_settings")
    .update({ n_host_cap: 2 })
    .eq("id", 1);
  assert(!adminSettingsErr, "Admin can write to app_settings");

  // Non-admin cannot read audit_log.
  const { data: auditRead } = await u.bob.client.from("audit_log").select("id");
  assert(
    !auditRead || auditRead.length === 0,
    "Non-admin cannot read audit_log",
  );

  // Admin can read audit_log.
  const { error: adminAuditErr } = await u.alice.client
    .from("audit_log")
    .select("id");
  assert(!adminAuditErr, "Admin can read audit_log");

  // Non-admin cannot insert warnings.
  const { error: warnErr } = await u.bob.client.from("warnings").insert({
    user_id: u.bob.userId,
    reason: "self-granted warning",
  });
  assert(!!warnErr, "Non-admin cannot insert warnings");

  // Non-admin cannot insert suspensions.
  const { error: suspErr } = await u.bob.client.from("suspensions").insert({
    user_id: u.bob.userId,
    severity: "standard",
    reason: "self-suspension",
    ends_at: future(1),
  });
  assert(!!suspErr, "Non-admin cannot insert suspensions");

  // Non-admin cannot read outbound_notifications.
  const { data: notifRead } = await u.bob.client
    .from("outbound_notifications")
    .select("id");
  assert(
    !notifRead || notifRead.length === 0,
    "Non-admin cannot read outbound_notifications",
  );
}

/**
 * Group 11 — Chat Grace Period
 * PRD §3.6, CHAT-7, messages_insert_policy.
 *
 * The session must start in the future, so this test simulates an expired
 * grace window by temporarily setting chat_grace_period_days to a negative value.
 */
async function testChatGracePeriod(u: Record<string, UserHandle>) {
  section("11 · Chat Grace Period Boundary");

  const { data: originalSettings, error: settingsReadErr } = await admin
    .from("app_settings")
    .select("chat_grace_period_days, n_host_cap, n_total_cap")
    .eq("id", 1)
    .single();

  if (settingsReadErr || !originalSettings) {
    assert(
      false,
      "Could not read settings for chat grace-period test",
      settingsReadErr?.message ?? "No app_settings row found",
    );
    return;
  }

  try {
    // Earlier tests may have changed these limits. Raise them for session setup.
    const { error: limitsErr } = await admin
      .from("app_settings")
      .update({ n_host_cap: 99, n_total_cap: 99 })
      .eq("id", 1);

    if (limitsErr) {
      assert(
        false,
        "Could not raise limits for chat grace-period test",
        limitsErr.message,
      );
      return;
    }

    const { data: testSession, error: sessionErr } = await makeSession(u.bob, {
      spots_total: 2,
      course_id: csc207,
      starts_at: future(2000),
      ends_at: future(2001),
    });

    if (sessionErr || !testSession) {
      assert(
        false,
        "Could not create session for chat grace-period test",
        sessionErr?.message ?? "Session insert returned no row",
      );
      return;
    }

    const { error: joinErr } = await u.carol.client.rpc("join_session", {
      p_session_id: testSession.id,
    });

    if (joinErr) {
      assert(
        false,
        "Could not join session for chat grace-period test",
        joinErr.message,
      );
      return;
    }

    const { error: activeErr } = await u.carol.client.from("messages").insert({
      session_id: testSession.id,
      sender_id: u.carol.userId,
      content: "Message while grace period is open",
    });
    assert(
      !activeErr,
      "Member can send message while the grace window is open",
      activeErr?.message,
    );

    const { error: shortenGraceErr } = await admin
      .from("app_settings")
      .update({ chat_grace_period_days: -999 })
      .eq("id", 1);

    if (shortenGraceErr) {
      assert(
        false,
        "Could not simulate an expired chat grace period",
        shortenGraceErr.message,
      );
      return;
    }

    const { error: expiredErr } = await u.carol.client.from("messages").insert({
      session_id: testSession.id,
      sender_id: u.carol.userId,
      content: "Message after grace expiry",
    });
    assert(
      !!expiredErr,
      "Message blocked when grace period expired (messages_insert_policy)",
      expiredErr?.message,
    );

    // Message reads and membership checks should not depend on the grace window.
    const { error: readErr } = await u.carol.client
      .from("messages")
      .select()
      .eq("session_id", testSession.id);
    assert(
      !readErr,
      "Member can read history after the grace period expires",
      readErr?.message,
    );

    const { data: nonMemberRead, error: nonMemberReadErr } = await u.dana.client
      .from("messages")
      .select()
      .eq("session_id", testSession.id);
    assert(
      !nonMemberReadErr && (!nonMemberRead || nonMemberRead.length === 0),
      "Non-member cannot read messages",
      nonMemberReadErr?.message,
    );

    const { error: nonMemberWriteErr } = await u.dana.client
      .from("messages")
      .insert({
        session_id: testSession.id,
        sender_id: u.dana.userId,
        content: "Injected",
      });
    assert(
      !!nonMemberWriteErr,
      "Non-member cannot write messages",
      nonMemberWriteErr?.message,
    );
  } finally {
    const { error: restoreErr } = await admin
      .from("app_settings")
      .update({
        chat_grace_period_days: originalSettings.chat_grace_period_days,
        n_host_cap: originalSettings.n_host_cap,
        n_total_cap: originalSettings.n_total_cap,
      })
      .eq("id", 1)
      .select("id")
      .single();

    assert(
      !restoreErr,
      "Chat grace-period test settings restored",
      restoreErr?.message,
    );
  }
}

/**
 * Group 12 — Course Enrollment Limit
 * PRD COURSE-LIMIT, check_max_courses_limit trigger.
 */
async function testCourseLimits(u: Record<string, UserHandle>) {
  section("12 · Course Enrollment Limit (max 6)");

  // Alice is enrolled in 2 courses. Add 4 more to reach 6.
  const extraCourses = [
    csc258,
    csc263,
    mat102,
    mat232,
  ];
  for (const courseId of extraCourses) {
    await admin
      .from("user_courses")
      .insert({ user_id: u.alice.userId, course_id: courseId });
  }

  const { data: count } = await admin
    .from("user_courses")
    .select("course_id")
    .eq("user_id", u.alice.userId);
  assert(
    count?.length === 6,
    `Alice now has 6 enrolled courses (got ${count?.length})`,
  );

  // 7th course should be rejected.
  const { error: limitErr } = await admin.from("user_courses").insert({
    user_id: u.alice.userId,
    course_id: sta256,
  });
  assert(!!limitErr, "7th course insertion rejected (check_max_courses_limit)");

  // Clean up extra enrollments.
  await admin
    .from("user_courses")
    .delete()
    .eq("user_id", u.alice.userId)
    .in("course_id", extraCourses);
}

/**
 * Group 13 — Host Gender Eligibility & Immutable Gender Preference
 * PRD §3.7 — enforce_host_gender_eligibility (BEFORE INSERT) and
 * prevent_gender_preference_change (BEFORE UPDATE OF gender_preference),
 * migration 20261219120000.
 */
async function testHostGenderEligibility(u: Record<string, UserHandle>) {
  section("13 · Host Gender Eligibility & Immutable Gender Preference");

  // Earlier groups (10 · Admin Access) leave n_host_cap at 2. Raise the caps
  // so the cap triggers don't reject inserts before the gender trigger is
  // reached, then restore whatever was there.
  const { data: originalCaps } = await admin
    .from("app_settings")
    .select("n_host_cap, n_total_cap")
    .eq("id", 1)
    .single();
  assert(!!originalCaps, "Setup: read host/total caps");
  if (!originalCaps) return;

  await admin
    .from("app_settings")
    .update({ n_host_cap: 99, n_total_cap: 99 })
    .eq("id", 1);
  try {
    await runHostGenderEligibility(u);
  } finally {
    await admin.from("app_settings").update(originalCaps).eq("id", 1);
  }
}

async function runHostGenderEligibility(u: Record<string, UserHandle>) {
  const ELIGIBILITY_MSG = /can host a (wo)?men-only session/;

  // ── Rejected at INSERT ──
  // Each attempt uses a unique title so we can confirm via admin that no row
  // was written. A rejected insert must leave nothing behind — not a row that
  // RLS merely hides from its own host.
  const rejectedCases: Array<[string, UserHandle, string]> = [
    ["Male host cannot create a women_only session", u.bob, "women_only"],
    ["Female host cannot create a men_only session", u.carol, "men_only"],
    ["PNS host cannot create a women_only session", u.sam, "women_only"],
    ["PNS host cannot create a men_only session", u.sam, "men_only"],
  ];
  let hour = 1000;
  for (const [name, host, preference] of rejectedCases) {
    const title = `gender-eligibility: ${name}`;
    const { error } = await makeSession(host, {
      title,
      gender_preference: preference,
      starts_at: future(hour),
      ends_at: future(hour + 2),
    });
    hour += 10;
    const { count } = await admin
      .from("study_sessions")
      .select("id", { count: "exact", head: true })
      .eq("title", title);
    assert(
      !!error && ELIGIBILITY_MSG.test(error.message) && count === 0,
      name,
      !error
        ? "insert was accepted"
        : `error: "${error.message}", rows written: ${count}`,
    );
  }

  // Triggers are not bypassed by the service role (unlike RLS).
  const { error: adminMismatchErr } = await admin.from("study_sessions").insert({
    title: "gender-eligibility: service role mismatch",
    host_id: u.alice.userId, // alice is Male
    course_id: csc207,
    starts_at: future(1050),
    ends_at: future(1052),
    location: "Library",
    spots_total: 3,
    gender_preference: "women_only",
  });
  assert(
    !!adminMismatchErr && ELIGIBILITY_MSG.test(adminMismatchErr.message),
    "Service role cannot insert a male-hosted women_only session",
    adminMismatchErr?.message ?? "insert was accepted",
  );

  // ── Accepted at INSERT ──
  const carolWomen = await makeSession(u.carol, {
    title: "gender-eligibility: female women_only",
    gender_preference: "women_only",
    starts_at: future(1100),
    ends_at: future(1102),
  });
  assert(
    !carolWomen.error && !!carolWomen.data,
    "Female host can create a women_only session",
    carolWomen.error?.message,
  );

  const bobMen = await makeSession(u.bob, {
    title: "gender-eligibility: male men_only",
    gender_preference: "men_only",
    starts_at: future(1110),
    ends_at: future(1112),
  });
  assert(
    !bobMen.error && !!bobMen.data,
    "Male host can create a men_only session",
    bobMen.error?.message,
  );

  const samOpen = await makeSession(u.sam, {
    title: "gender-eligibility: PNS open_to_all",
    gender_preference: "open_to_all",
    starts_at: future(1120),
    ends_at: future(1122),
  });
  assert(
    !samOpen.error && !!samOpen.data,
    "PNS host can create an open_to_all session",
    samOpen.error?.message,
  );

  // ── gender_preference is immutable after creation ──
  const IMMUTABLE_MSG = /gender preference cannot be changed/;

  async function storedPreference(sessionId: string) {
    const { data } = await admin
      .from("study_sessions")
      .select("gender_preference, note")
      .eq("id", sessionId)
      .single();
    return data;
  }

  if (carolWomen.data) {
    const id = carolWomen.data.id;

    const { error: narrowErr } = await u.carol.client
      .from("study_sessions")
      .update({ gender_preference: "open_to_all" })
      .eq("id", id);
    const afterNarrow = await storedPreference(id);
    assert(
      !!narrowErr &&
        IMMUTABLE_MSG.test(narrowErr.message) &&
        afterNarrow?.gender_preference === "women_only",
      "Host cannot change women_only → open_to_all",
      narrowErr?.message ?? "update was accepted",
    );

    // Including the column with its current value is fine (UPDATE OF fires,
    // but OLD/NEW are equal) — the rest of the update goes through.
    const { error: sameValueErr } = await u.carol.client
      .from("study_sessions")
      .update({ gender_preference: "women_only", note: "same-value update" })
      .eq("id", id);
    const afterSame = await storedPreference(id);
    assert(
      !sameValueErr && afterSame?.note === "same-value update",
      "Update that repeats the current gender_preference is allowed",
      sameValueErr?.message,
    );

    const { error: adminChangeErr } = await admin
      .from("study_sessions")
      .update({ gender_preference: "open_to_all" })
      .eq("id", id);
    const afterAdmin = await storedPreference(id);
    assert(
      !!adminChangeErr &&
        IMMUTABLE_MSG.test(adminChangeErr.message) &&
        afterAdmin?.gender_preference === "women_only",
      "Service role cannot change gender_preference either",
      adminChangeErr?.message ?? "update was accepted",
    );
  }

  if (samOpen.data) {
    const id = samOpen.data.id;
    const { error: widenErr } = await u.sam.client
      .from("study_sessions")
      .update({ gender_preference: "men_only" })
      .eq("id", id);
    const afterWiden = await storedPreference(id);
    assert(
      !!widenErr &&
        IMMUTABLE_MSG.test(widenErr.message) &&
        afterWiden?.gender_preference === "open_to_all",
      "Host cannot change open_to_all → men_only",
      widenErr?.message ?? "update was accepted",
    );
  }
}

/**
 * Group 14 — users / user_courses write lockdown
 * Column-level UPDATE grant on users (first_name, last_name only), no direct
 * INSERT/DELETE on users, no UPDATE on user_courses. Migration 20261219120000.
 * Permission failures surface as Postgres error 42501.
 */
async function testUserWriteLockdown(u: Record<string, UserHandle>) {
  section("14 · users / user_courses Write Lockdown");

  async function bobRow() {
    const { data } = await admin
      .from("users")
      .select("first_name, last_name, gender, email, is_admin, suspended_until")
      .eq("id", u.bob.userId)
      .single();
    return data;
  }

  const original = await bobRow();
  assert(!!original, "Setup: read bob's users row");
  if (!original) return;

  // ── Allowed: name ──
  const { error: renameErr } = await u.bob.client
    .from("users")
    .update({ first_name: "Robert", last_name: "Renamed" })
    .eq("id", u.bob.userId);
  const renamed = await bobRow();
  assert(
    !renameErr &&
      renamed?.first_name === "Robert" &&
      renamed?.last_name === "Renamed",
    "User can update their own first_name and last_name",
    renameErr?.message,
  );

  // Restore through the user's own client (exercises the grant again).
  const { error: restoreErr } = await u.bob.client
    .from("users")
    .update({ first_name: original.first_name, last_name: original.last_name })
    .eq("id", u.bob.userId);
  assert(!restoreErr, "User can rename back", restoreErr?.message);

  // ── Rejected: protected columns ──
  const protectedUpdates: Array<[string, Record<string, unknown>]> = [
    ["gender", { gender: "Female" }],
    ["email", { email: "someone.else@mail.utoronto.ca" }],
    ["is_admin", { is_admin: true }],
    ["suspended_until", { suspended_until: future(1) }],
  ];
  for (const [column, patch] of protectedUpdates) {
    const { error } = await u.bob.client
      .from("users")
      .update(patch)
      .eq("id", u.bob.userId);
    const after = await bobRow();
    const unchanged =
      JSON.stringify(after?.[column as keyof typeof after]) ===
      JSON.stringify(original[column as keyof typeof original]);
    assert(
      error?.code === "42501" && unchanged,
      `User cannot update their own ${column}`,
      error ? `${column} changed: ${!unchanged}` : "update was accepted",
    );
  }

  // A mixed update is all-or-nothing: the allowed column isn't applied either.
  const { error: mixedErr } = await u.bob.client
    .from("users")
    .update({ first_name: "Sneaky", gender: "Female" })
    .eq("id", u.bob.userId);
  const afterMixed = await bobRow();
  assert(
    mixedErr?.code === "42501" &&
      afterMixed?.first_name === original.first_name &&
      afterMixed?.gender === original.gender,
    "Update mixing allowed + protected columns is rejected entirely",
    mixedErr?.message ?? "update was accepted",
  );

  // No direct INSERT / DELETE on users.
  const { error: insertErr } = await u.bob.client.from("users").insert({
    id: crypto.randomUUID(),
    email: "fake.user@mail.utoronto.ca",
    first_name: "Fake",
    last_name: "User",
    gender: "Male",
  });
  assert(
    insertErr?.code === "42501",
    "User cannot INSERT into users directly",
    insertErr?.message ?? "insert was accepted",
  );

  const { error: deleteErr } = await u.bob.client
    .from("users")
    .delete()
    .eq("id", u.bob.userId);
  const stillThere = await bobRow();
  assert(
    deleteErr?.code === "42501" && !!stillThere,
    "User cannot DELETE their own users row directly",
    deleteErr?.message ?? "delete was not rejected",
  );

  // ── user_courses: no in-place UPDATE, delete + insert still works ──
  const { error: courseUpdateErr } = await u.carol.client
    .from("user_courses")
    .update({ course_id: sta256 })
    .eq("user_id", u.carol.userId)
    .eq("course_id", mat102);
  const { data: carolCourses } = await admin
    .from("user_courses")
    .select("course_id")
    .eq("user_id", u.carol.userId);
  const carolCourseIds = (carolCourses ?? []).map((c) => c.course_id);
  assert(
    courseUpdateErr?.code === "42501" &&
      carolCourseIds.includes(mat102) &&
      !carolCourseIds.includes(sta256),
    "User cannot UPDATE a user_courses row in place",
    courseUpdateErr?.message ?? "update was accepted",
  );

  const { error: dropErr } = await u.carol.client
    .from("user_courses")
    .delete()
    .eq("user_id", u.carol.userId)
    .eq("course_id", mat102);
  const { error: addErr } = await u.carol.client
    .from("user_courses")
    .insert({ user_id: u.carol.userId, course_id: mat102 });
  assert(
    !dropErr && !addErr,
    "User can still drop and re-add a course (DELETE + INSERT)",
    dropErr?.message ?? addErr?.message,
  );
}

/**
 * Group 15 — Session Expiry
 * TODO B1/B2, migration 20261222043433_add_session_expiry.
 *
 * A session can't be created in the past: enforce_session_future fires for
 * every role, service role included. So this creates sessions that start a
 * few seconds from now, waits for them to start / end, and calls
 * expire_sessions() directly instead of waiting for the 15-minute pg_cron run.
 *
 * The waits include a few seconds of margin because the test compares Node's
 * clock with the database's, and Docker on Windows can drift by a second or two.
 */
const ACTIVE_STATUSES = ["upcoming", "full", "ongoing"];
const CLOCK_MARGIN_MS = 3_000;

const secondsFromNow = (s: number) =>
  new Date(Date.now() + s * 1_000).toISOString();

async function sleepUntil(iso: string) {
  const ms = new Date(iso).getTime() + CLOCK_MARGIN_MS - Date.now();
  if (ms > 0) await new Promise((r) => setTimeout(r, ms));
}

async function setCaps(hostCap: number, totalCap: number) {
  await admin
    .from("app_settings")
    .update({ n_host_cap: hostCap, n_total_cap: totalCap })
    .eq("id", 1);
}

/** Sessions this user hosts that count against n_host_cap. */
async function countActiveHosted(userId: string): Promise<number | null> {
  const { count, error } = await admin
    .from("study_sessions")
    .select("id", { count: "exact", head: true })
    .eq("host_id", userId)
    .in("status", ACTIVE_STATUSES);
  assert(!error && count !== null, "Setup: count active hosted sessions", error?.message);
  return error ? null : count;
}

/** Sessions this user is a member of that count against n_total_cap. */
async function countActiveMemberships(userId: string): Promise<number | null> {
  const { count, error } = await admin
    .from("session_members")
    .select("session_id, study_sessions!inner(status)", {
      count: "exact",
      head: true,
    })
    .eq("user_id", userId)
    .in("study_sessions.status", ACTIVE_STATUSES);
  assert(!error && count !== null, "Setup: count active memberships", error?.message);
  return error ? null : count;
}

async function testSessionExpiry(u: Record<string, UserHandle>) {
  section("15 · Session Expiry (expire_sessions)");

  const { data: originalCaps } = await admin
    .from("app_settings")
    .select("n_host_cap, n_total_cap")
    .eq("id", 1)
    .single();
  assert(!!originalCaps, "Setup: read host/total caps");
  if (!originalCaps) return;

  await setCaps(99, 99);
  try {
    await runSessionExpiry(u);
  } finally {
    await admin.from("app_settings").update(originalCaps).eq("id", 1);
  }
}

async function runSessionExpiry(u: Record<string, UserHandle>) {
  // ── The REVOKE: only pg_cron (postgres) and the service role may run it ──
  const { error: userRpcErr } = await u.bob.client.rpc("expire_sessions");
  assert(!!userRpcErr, "Authenticated user cannot call expire_sessions()");

  const anonClient = createClient(LOCAL_URL, ANON_KEY, {
    auth: { persistSession: false },
  });
  const { error: anonRpcErr } = await anonClient.rpc("expire_sessions");
  assert(!!anonRpcErr, "Anonymous caller cannot call expire_sessions()");

  // ── Setup ──
  // Different hosts, so the near-now sessions don't trip the overlap check.
  //   willGoOngoing: starts in 5s, ends in 20s  → ongoing, then completed
  //   willSkip:      starts in 5s, ends in 10s  → completed without ever
  //                  being seen as ongoing (started AND ended between runs)
  //   willCancel:    near-now, cancelled before it ends → must stay cancelled
  //   farFuture:     next month → must stay upcoming
  const willGoOngoing = await makeSession(u.bob, {
    starts_at: secondsFromNow(5),
    ends_at: secondsFromNow(20),
  });
  const willSkip = await makeSession(u.sam, {
    starts_at: secondsFromNow(5),
    ends_at: secondsFromNow(10),
  });
  const willCancel = await makeSession(u.alice, {
    starts_at: secondsFromNow(5),
    ends_at: secondsFromNow(10),
  });
  const farFuture = await makeSession(u.bob, {
    starts_at: future(1500),
    ends_at: future(1502),
  });

  const setupErr =
    willGoOngoing.error ?? willSkip.error ?? willCancel.error ?? farFuture.error;
  assert(!setupErr, "Setup: create near-now and future sessions", setupErr?.message);
  if (!willGoOngoing.data || !willSkip.data || !willCancel.data || !farFuture.data) {
    return;
  }
  const ids = {
    ongoing: willGoOngoing.data.id,
    skip: willSkip.data.id,
    cancel: willCancel.data.id,
    future: farFuture.data.id,
  };

  const { error: cancelErr } = await u.alice.client
    .from("study_sessions")
    .update({ status: "cancelled" })
    .eq("id", ids.cancel);
  assert(!cancelErr, "Setup: solo host cancels a near-now session", cancelErr?.message);

  // ── Before expiry: the live session counts against both of sam's caps ──
  // Done before the wait, so a pg_cron run landing mid-test can't interfere.
  const hostedBefore = await countActiveHosted(u.sam.userId);
  const totalBefore = await countActiveMemberships(u.sam.userId);
  if (hostedBefore === null || totalBefore === null) return;

  await setCaps(hostedBefore, 99);
  const hostCapBefore = await makeSession(u.sam, {
    starts_at: future(1620),
    ends_at: future(1622),
  });
  assert(
    !!hostCapBefore.error?.message.includes("host sessions cap"),
    "Before expiry: a live session counts against the host cap",
    hostCapBefore.error?.message ?? "insert was accepted",
  );

  await setCaps(99, totalBefore);
  const totalCapBefore = await makeSession(u.sam, {
    starts_at: future(1630),
    ends_at: future(1632),
  });
  assert(
    !!totalCapBefore.error?.message.includes("total active sessions cap"),
    "Before expiry: a live session counts against the total cap",
    totalCapBefore.error?.message ?? "insert was accepted",
  );
  await setCaps(99, 99);

  // ── First run: after willSkip has ended, while willGoOngoing is running ──
  await sleepUntil(String(willSkip.data.ends_at));

  const { error: expireErr } = await admin.rpc("expire_sessions");
  assert(!expireErr, "Service role can call expire_sessions()", expireErr?.message);

  const readStatuses = async () => {
    const { data } = await admin
      .from("study_sessions")
      .select("id, status")
      .in("id", Object.values(ids));
    const byId = new Map((data ?? []).map((r) => [r.id, r.status]));
    return {
      ongoing: byId.get(ids.ongoing),
      skip: byId.get(ids.skip),
      cancel: byId.get(ids.cancel),
      future: byId.get(ids.future),
    };
  };

  const afterFirst = await readStatuses();
  assert(
    afterFirst.ongoing === "ongoing",
    "Started but not ended → ongoing",
    `got ${afterFirst.ongoing}`,
  );
  assert(
    afterFirst.skip === "completed",
    "Started and ended between runs → completed (skips ongoing)",
    `got ${afterFirst.skip}`,
  );
  assert(
    afterFirst.cancel === "cancelled",
    "Cancelled session is never touched",
    `got ${afterFirst.cancel}`,
  );
  assert(
    afterFirst.future === "upcoming",
    "Future session stays upcoming",
    `got ${afterFirst.future}`,
  );

  // ── Running it again straight away changes nothing ──
  await admin.rpc("expire_sessions");
  const afterRepeat = await readStatuses();
  assert(
    JSON.stringify(afterRepeat) === JSON.stringify(afterFirst),
    "Second run with no time passing changes nothing",
    `${JSON.stringify(afterFirst)} → ${JSON.stringify(afterRepeat)}`,
  );

  // ── After expiry: same cap values as before, now with room ──
  const hostedAfter = await countActiveHosted(u.sam.userId);
  assert(
    hostedAfter === hostedBefore - 1,
    "Completed session no longer counted as an active hosted session",
    `before ${hostedBefore}, after ${hostedAfter}`,
  );

  await setCaps(hostedBefore, 99);
  const hostCapAfter = await makeSession(u.sam, {
    starts_at: future(1640),
    ends_at: future(1642),
  });
  assert(
    !hostCapAfter.error,
    "After expiry: the same host cap now allows a new session",
    hostCapAfter.error?.message,
  );
  // Take that session back out of the count so the total-cap check below
  // starts from the same place it did before expiry.
  if (hostCapAfter.data) {
    await admin
      .from("study_sessions")
      .update({ status: "cancelled" })
      .eq("id", hostCapAfter.data.id);
  }

  await setCaps(99, totalBefore);
  const totalCapAfter = await makeSession(u.sam, {
    starts_at: future(1650),
    ends_at: future(1652),
  });
  assert(
    !totalCapAfter.error,
    "After expiry: the same total cap now allows a new session",
    totalCapAfter.error?.message,
  );
  await setCaps(99, 99);

  // ── Second run: after willGoOngoing has ended → ongoing becomes completed ──
  await sleepUntil(String(willGoOngoing.data.ends_at));
  await admin.rpc("expire_sessions");
  const afterSecond = await readStatuses();
  assert(
    afterSecond.ongoing === "completed",
    "Ongoing session that has ended → completed",
    `got ${afterSecond.ongoing}`,
  );
}

/**
 * Group 16 — Session Host Name
 * TODO F2, migration 20261228055200_add_session_host_name.
 *
 * get_session_host_name() must give the host's full name to anyone who can see
 * the session, and nothing to anyone who can't.
 */
async function testSessionHostName(u: Record<string, UserHandle>) {
  section("16 · Session Host Name (get_session_host_name)");

  // Earlier groups put the normal caps back; main() restores the originals.
  await setCaps(99, 99);

  const { data: carolProfile } = await admin
    .from("users")
    .select("first_name, last_name")
    .eq("id", u.carol.userId)
    .single();
  const carolName = `${carolProfile?.first_name} ${carolProfile?.last_name}`;
  const womenOnly = await makeSession(u.carol, {
    starts_at: future(900),
    ends_at: future(902),
    gender_preference: "women_only",
  });
  const openToAll = await makeSession(u.carol, {
    starts_at: future(910),
    ends_at: future(912),
  });
  assert(
    !!carolProfile && !!womenOnly.data && !!openToAll.data,
    "Setup: Carol hosts a women-only and an open session",
    womenOnly.error?.message ?? openToAll.error?.message,
  );
  if (!carolProfile || !womenOnly.data || !openToAll.data) return;

  const hostName = (client: UserHandle["client"], sessionId: string) =>
    client.rpc("get_session_host_name", { p_session_id: sessionId });
  // Checks !error too: without it, a broken function would pass as "no name".
  const getsNothing = (r: { data: unknown; error: unknown }) =>
    !r.error && r.data === null;

  const asHost = await hostName(u.carol.client, womenOnly.data.id);
  assert(
    asHost.data === carolName,
    "Host gets their own full name",
    asHost.error?.message,
  );

  const asEligible = await hostName(u.bob.client, openToAll.data.id);
  assert(
    asEligible.data === carolName,
    "Another student who can see the session gets the host's full name",
    asEligible.error?.message,
  );

  assert(
    getsNothing(await hostName(u.bob.client, womenOnly.data.id)),
    "Male student gets no name for a women-only session",
  );
  assert(
    getsNothing(await hostName(u.sam.client, womenOnly.data.id)),
    "'Prefer not to say' student gets no name for a women-only session",
  );
  assert(
    getsNothing(await hostName(u.dana.client, openToAll.data.id)),
    "Student not enrolled in the course gets no name",
  );
  assert(
    getsNothing(await hostName(u.bob.client, crypto.randomUUID())),
    "Unknown session id gives the same answer as a hidden session",
  );

  const anonClient = createClient(LOCAL_URL, ANON_KEY, {
    auth: { persistSession: false },
  });
  const asAnon = await hostName(anonClient, openToAll.data.id);
  assert(!!asAnon.error, "Anonymous caller cannot call get_session_host_name()");

  // The helper has no access check, so the API must not expose it.
  const direct = await u.bob.client
    .schema("private")
    .rpc("user_full_name", { p_user_id: u.carol.userId });
  assert(
    !!direct.error && direct.data === null,
    "private.user_full_name() cannot be called through the API",
  );

  const { data: carolRow, error: carolRowErr } = await u.bob.client
    .from("users")
    .select("first_name, email, gender")
    .eq("id", u.carol.userId);
  assert(
    !carolRowErr && carolRow?.length === 0,
    "Students still can't read another student's row in users",
    carolRowErr?.message,
  );
}

/**
 * Group 17 — Booking Details Are Members-Only
 * PRD §3.3, migration *_restrict_booking_details_to_members.
 *
 * booking_name and booking_room must reach members through
 * get_session_booking(), and nobody else through any path.
 */
async function testBookingDetails(u: Record<string, UserHandle>) {
  section("17 · Booking Details Are Members-Only (get_session_booking)");

  await setCaps(99, 99);

  const bookingFields = {
    utm_booking_included: true,
    booking_name: "Group 17 booking",
    booking_room: "MN2130",
    booking_building: "Library",
  };
  const booked = await makeSession(u.carol, {
    starts_at: future(920),
    ends_at: future(922),
    ...bookingFields,
  });
  const womenOnly = await makeSession(u.carol, {
    starts_at: future(930),
    ends_at: future(932),
    gender_preference: "women_only",
    ...bookingFields,
  });
  const unbooked = await makeSession(u.carol, {
    starts_at: future(940),
    ends_at: future(942),
  });
  assert(
    !!booked.data && !!womenOnly.data && !!unbooked.data,
    "Setup: Carol hosts two booked sessions and one without a booking",
    booked.error?.message ?? womenOnly.error?.message ?? unbooked.error?.message,
  );
  if (!booked.data || !womenOnly.data || !unbooked.data) return;
  const bookedId = booked.data.id;

  const getBooking = (client: UserHandle["client"], sessionId: string) =>
    client.rpc("get_session_booking", { p_session_id: sessionId });
  type Result = { data: unknown; error: { message: string } | null };
  const getsBooking = ({ data, error }: Result) => {
    const rows = data as { booking_name: string; booking_room: string }[] | null;
    return (
      !error &&
      rows?.length === 1 &&
      rows[0].booking_name === bookingFields.booking_name &&
      rows[0].booking_room === bookingFields.booking_room
    );
  };
  // Checks !error too: without it, a broken function would pass as "nothing".
  const getsNothing = ({ data, error }: Result) =>
    !error && Array.isArray(data) && data.length === 0;

  // ── Through the function ──
  const asHost = await getBooking(u.carol.client, bookedId);
  assert(getsBooking(asHost), "Host gets the booking name and room", asHost.error?.message);

  const beforeJoin = await getBooking(u.bob.client, bookedId);
  assert(
    getsNothing(beforeJoin),
    "Classmate who hasn't joined gets nothing",
    beforeJoin.error?.message,
  );

  const { error: joinErr } = await u.bob.client.rpc("join_session", {
    p_session_id: bookedId,
  });
  assert(!joinErr, "Setup: Bob joins the booked session", joinErr?.message);
  const afterJoin = await getBooking(u.bob.client, bookedId);
  assert(
    getsBooking(afterJoin),
    "The same classmate gets the booking after joining",
    afterJoin.error?.message,
  );

  const { error: leaveErr } = await u.bob.client
    .from("session_members")
    .delete()
    .eq("session_id", bookedId)
    .eq("user_id", u.bob.userId);
  assert(!leaveErr, "Setup: Bob leaves again", leaveErr?.message);
  assert(
    getsNothing(await getBooking(u.bob.client, bookedId)),
    "A member who left gets nothing",
  );

  assert(
    getsNothing(await getBooking(u.bob.client, womenOnly.data.id)),
    "Male student gets nothing for a women-only session",
  );
  assert(
    getsNothing(await getBooking(u.dana.client, bookedId)),
    "Student not enrolled in the course gets nothing",
  );
  assert(
    getsNothing(await getBooking(u.carol.client, unbooked.data.id)),
    "Session without a booking gives nothing, even to its host",
  );

  const anonClient = createClient(LOCAL_URL, ANON_KEY, {
    auth: { persistSession: false },
  });
  const asAnon = await getBooking(anonClient, bookedId);
  assert(!!asAnon.error, "Anonymous caller cannot call get_session_booking()");

  const direct = await u.bob.client
    .schema("private")
    .rpc("session_booking", { p_session_id: bookedId });
  assert(
    !!direct.error && direct.data === null,
    "private.session_booking() cannot be called through the API",
  );

  // ── Around the function ──
  // 42501 = insufficient_privilege. Any other error would mean the query was
  // wrong, not that access was denied.
  for (const columns of ["booking_name", "booking_room", "*"]) {
    const { error } = await u.bob.client
      .from("study_sessions")
      .select(columns)
      .eq("id", bookedId);
    assert(
      error?.code === "42501",
      `Selecting ${columns} from study_sessions is denied`,
      error?.message ?? "query succeeded",
    );
  }

  const { error: filterErr } = await u.bob.client
    .from("study_sessions")
    .select("id")
    .eq("booking_room", bookingFields.booking_room);
  assert(
    filterErr?.code === "42501",
    "Filtering by booking_room is denied, so it can't be guessed",
    filterErr?.message ?? "query succeeded",
  );

  const { data: viaMembers, error: embedErr } = await u.carol.client
    .from("session_members")
    .select("study_sessions(booking_name)")
    .eq("session_id", bookedId);
  assert(
    embedErr?.code === "42501",
    "Reading booking_name through session_members is denied",
    embedErr?.message ?? JSON.stringify(viaMembers),
  );

  const { data: visible, error: visibleErr } = await u.bob.client
    .from("study_sessions")
    .select("utm_booking_included, booking_building")
    .eq("id", bookedId)
    .single();
  assert(
    visible?.utm_booking_included === true &&
      visible?.booking_building === "Library",
    "Non-members still see that a room is booked, and the building",
    visibleErr?.message,
  );

  const { error: editErr } = await u.carol.client
    .from("study_sessions")
    .update({ booking_room: "MN3100" })
    .eq("id", bookedId);
  const { data: edited } = await admin
    .from("study_sessions")
    .select("booking_room")
    .eq("id", bookedId)
    .single();
  assert(
    !editErr && edited?.booking_room === "MN3100",
    "Host can still change the booking room",
    editErr?.message ?? `got ${edited?.booking_room}`,
  );
}

/**
 * Group 18 — Session Exists
 * TODO G2, migration 20261229100052_add_session_exists.
 *
 * session_exists() must say yes for a session that RLS hides, whatever the
 * reason, and no for one that isn't there. The session itself must stay hidden.
 */
async function testSessionExists(u: Record<string, UserHandle>) {
  section("18 · Session Exists (session_exists)");

  await setCaps(99, 99);

  const womenOnly = await makeSession(u.carol, {
    starts_at: future(950),
    ends_at: future(952),
    gender_preference: "women_only",
  });
  const openToAll = await makeSession(u.carol, {
    starts_at: future(960),
    ends_at: future(962),
  });
  assert(
    !!womenOnly.data && !!openToAll.data,
    "Setup: Carol hosts a women-only and an open session",
    womenOnly.error?.message ?? openToAll.error?.message,
  );
  if (!womenOnly.data || !openToAll.data) return;
  const womenOnlyId = womenOnly.data.id;
  const openToAllId = openToAll.data.id;

  const sessionExists = (client: UserHandle["client"], sessionId: string) =>
    client.rpc("session_exists", { p_session_id: sessionId });

  // Both halves matter: the function says yes, and RLS still hides the row.
  // Compares with === true so that returning anything more than a yes fails.
  async function assertHiddenButExists(
    user: UserHandle,
    sessionId: string,
    who: string,
  ) {
    const exists = await sessionExists(user.client, sessionId);
    assert(
      exists.data === true,
      `${who}: gets true`,
      exists.error?.message ?? `got ${JSON.stringify(exists.data)}`,
    );
    const { data: row, error } = await user.client
      .from("study_sessions")
      .select("id")
      .eq("id", sessionId)
      .maybeSingle();
    assert(
      !error && row === null,
      `${who}: still can't read the session`,
      error?.message,
    );
  }

  // ── Hidden sessions ──
  await assertHiddenButExists(
    u.bob,
    womenOnlyId,
    "Male student, women-only session",
  );
  await assertHiddenButExists(
    u.dana,
    openToAllId,
    "Student not enrolled in the course",
  );

  // Set directly, not through a suspensions row, so there is nothing to appeal
  // or delete afterwards. finally: a failure must not leave Sam suspended.
  try {
    const { error: suspendErr } = await admin
      .from("users")
      .update({ is_suspended: true })
      .eq("id", u.sam.userId);
    assert(!suspendErr, "Setup: Sam is suspended", suspendErr?.message);
    await assertHiddenButExists(u.sam, openToAllId, "Suspended student");
  } finally {
    const { error: restoreErr } = await admin
      .from("users")
      .update({ is_suspended: false })
      .eq("id", u.sam.userId);
    assert(!restoreErr, "Sam's suspension is lifted again", restoreErr?.message);
  }

  // ── Everything else ──
  const visible = await sessionExists(u.bob.client, openToAllId);
  assert(
    visible.data === true,
    "Student who can see the session gets true",
    visible.error?.message,
  );

  const unknown = await sessionExists(u.bob.client, crypto.randomUUID());
  assert(
    !unknown.error && unknown.data === false,
    "Unknown session id gives false",
    unknown.error?.message ?? `got ${JSON.stringify(unknown.data)}`,
  );

  const anonClient = createClient(LOCAL_URL, ANON_KEY, {
    auth: { persistSession: false },
  });
  const asAnon = await sessionExists(anonClient, openToAllId);
  // 42501 = insufficient_privilege. Any other error, such as a missing
  // function, would not mean that access was denied.
  assert(
    asAnon.error?.code === "42501",
    "Anonymous caller cannot call session_exists()",
    asAnon.error?.message ?? "call succeeded",
  );
}

/**
 * Group 19 — Feedback: Submit-Only Access & Cooldown
 * TODO G3a. Students can add feedback and read none of it. One message a minute
 * each, enforced by enforce_feedback_cooldown(). Suspended students may send
 * feedback too (PRD §3.11).
 *
 * Every row this group adds has FEEDBACK_MARKER in its message, so cleanup
 * can't delete feedback you sent by hand while testing locally.
 */
const FEEDBACK_MARKER = `[db-test ${crypto.randomUUID()}]`;

async function testFeedback(u: Record<string, UserHandle>) {
  section("19 · Feedback (submit-only, one a minute)");
  try {
    await runFeedback(u);
  } finally {
    const { error } = await admin
      .from("feedback")
      .delete()
      .like("message", `${FEEDBACK_MARKER}%`);
    assert(!error, "Test-created feedback is cleaned up", error?.message);
  }
}

async function runFeedback(u: Record<string, UserHandle>) {
  const send = (user: UserHandle, extra: Record<string, unknown> = {}) =>
    user.client
      .from("feedback")
      .insert({ type: "bug", message: `${FEEDBACK_MARKER} test`, ...extra });

  const rowsFrom = async (userId: string) => {
    const { data, error } = await admin
      .from("feedback")
      .select("id, created_at")
      .eq("user_id", userId)
      .like("message", `${FEEDBACK_MARKER}%`);
    if (error) throw new Error(`Could not read feedback: ${error.message}`);
    return data;
  };

  const COOLDOWN = "You can only submit one feedback per minute";
  // 42501 = insufficient_privilege. Checking the code matters: any other error,
  // such as the cooldown, would not mean that access was denied.
  const DENIED = "42501";

  // ── What the browser may not set ──
  // First, while Bob has no recent feedback, so the cooldown can't be the
  // reason these fail.
  const backdated = await send(u.bob, { created_at: past(24) });
  assert(
    backdated.error?.code === DENIED,
    "Student cannot set created_at (would get around the cooldown)",
    backdated.error?.message ?? "insert succeeded",
  );
  const forged = await send(u.bob, { user_id: u.carol.userId });
  assert(
    forged.error?.code === DENIED,
    "Student cannot set user_id (would send as someone else)",
    forged.error?.message ?? "insert succeeded",
  );

  // ── Message rules ──
  // 23514 = check_violation.
  const blank = await send(u.bob, { message: "   " });
  assert(
    blank.error?.code === "23514",
    "Message with only spaces is rejected",
    blank.error?.message ?? "insert succeeded",
  );
  const tooLong = await send(u.bob, {
    message: FEEDBACK_MARKER.padEnd(2001, "x"),
  });
  assert(
    tooLong.error?.code === "23514",
    "Message of 2001 characters is rejected",
    tooLong.error?.message ?? "insert succeeded",
  );

  // ── Sending, and the cooldown ──
  const first = await send(u.bob, {
    message: FEEDBACK_MARKER.padEnd(2000, "x"),
  });
  const bobRows = await rowsFrom(u.bob.userId);
  assert(
    !first.error && bobRows.length === 1,
    "Message of 2000 characters is saved with the sender's id",
    first.error?.message ?? `got ${bobRows.length} rows`,
  );

  const second = await send(u.bob);
  assert(
    second.error?.message.startsWith(COOLDOWN) === true,
    "Second message within a minute is rejected",
    second.error?.message ?? "insert succeeded",
  );

  const other = await send(u.dana);
  assert(
    !other.error,
    "Another student isn't affected by Bob's cooldown",
    other.error?.message,
  );

  // Move Bob's message back instead of waiting a minute.
  if (bobRows[0]) {
    await admin
      .from("feedback")
      .update({ created_at: new Date(Date.now() - 61_000).toISOString() })
      .eq("id", bobRows[0].id);
    const later = await send(u.bob);
    assert(
      !later.error,
      "Student can send again after a minute",
      later.error?.message,
    );
  }

  // ── Two requests at the same moment ──
  // Without the row lock in the trigger, both would see no recent message.
  const race = await Promise.all([send(u.carol), send(u.carol)]);
  const raceErrors = race.flatMap((r) => (r.error ? [r.error.message] : []));
  const carolRows = await rowsFrom(u.carol.userId);
  assert(
    carolRows.length === 1 &&
      raceErrors.length === 1 &&
      raceErrors[0].startsWith(COOLDOWN),
    "Two messages at the same moment: exactly one is saved",
    `${carolRows.length} saved, errors: ${JSON.stringify(raceErrors)}`,
  );

  // ── Reading, changing and deleting ──
  // Bob has rows of his own here, so "denied" isn't just an empty table.
  const read = await u.bob.client.from("feedback").select("id");
  assert(
    read.error?.code === DENIED,
    "Student cannot read feedback, not even their own",
    read.error?.message ?? `read ${read.data?.length} rows`,
  );
  const edit = await u.bob.client
    .from("feedback")
    .update({ message: "changed" })
    .eq("user_id", u.bob.userId);
  assert(
    edit.error?.code === DENIED,
    "Student cannot edit feedback",
    edit.error?.message ?? "update succeeded",
  );
  const remove = await u.bob.client
    .from("feedback")
    .delete()
    .eq("user_id", u.bob.userId);
  assert(
    remove.error?.code === DENIED,
    "Student cannot delete feedback",
    remove.error?.message ?? "delete succeeded",
  );

  const anonClient = createClient(LOCAL_URL, ANON_KEY, {
    auth: { persistSession: false },
  });
  const asAnon = await anonClient
    .from("feedback")
    .insert({ type: "bug", message: `${FEEDBACK_MARKER} anon` });
  assert(
    asAnon.error?.code === DENIED,
    "Signed-out visitor cannot send feedback",
    asAnon.error?.message ?? "insert succeeded",
  );

  // ── Suspended student ──
  // finally: a failure must not leave Sam suspended.
  try {
    const { error: suspendErr } = await admin
      .from("users")
      .update({ is_suspended: true })
      .eq("id", u.sam.userId);
    assert(!suspendErr, "Setup: Sam is suspended", suspendErr?.message);
    const suspended = await send(u.sam, { type: "other" });
    assert(
      !suspended.error,
      "Suspended student can send feedback",
      suspended.error?.message,
    );
  } finally {
    const { error: restoreErr } = await admin
      .from("users")
      .update({ is_suspended: false })
      .eq("id", u.sam.userId);
    assert(!restoreErr, "Sam's suspension is lifted again", restoreErr?.message);
  }

  // ── Deleted account ──
  // A throwaway account, because deleting a shared one would break other groups.
  const email = `feedback.${crypto.randomUUID().slice(0, 8)}@mail.utoronto.ca`;
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password: "testpassword123",
    email_confirm: true,
  });
  if (createErr || !created.user) {
    assert(false, "Setup: throwaway account created", createErr?.message);
    return;
  }
  try {
    const { error: profileErr } = await admin.from("users").insert({
      id: created.user.id,
      email,
      first_name: "Feedback",
      last_name: "Test",
      gender: "Prefer not to say",
    });
    assert(!profileErr, "Setup: throwaway profile created", profileErr?.message);
    const sent = await send(await signInAs(email));
    assert(!sent.error, "Setup: throwaway account sends feedback", sent.error?.message);
  } finally {
    const [row] = await rowsFrom(created.user.id);
    const { error: deleteErr } = await admin.auth.admin.deleteUser(
      created.user.id,
    );
    assert(!deleteErr, "Throwaway account is deleted", deleteErr?.message);
    const { data: kept } = await admin
      .from("feedback")
      .select("user_id")
      .eq("id", row?.id ?? created.user.id)
      .maybeSingle();
    assert(
      kept !== null && kept.user_id === null,
      "Feedback stays, without a sender, after the account is deleted",
      `got ${JSON.stringify(kept)}`,
    );
  }
}

/**
 * Group 20 — Suspension Expiry
 * TODO K1, migration 20270101050931_end_suspensions.
 *
 * Uses a throwaway account per case, not the shared ones: suspending someone
 * removes them from every active session, including any you made by hand.
 *
 * Calls expire_suspensions() directly instead of waiting for pg_cron. Unlike a
 * session, a suspension may be added with an end date already in the past, so
 * nothing here has to wait.
 */
async function testSuspensionExpiry(u: Record<string, UserHandle>) {
  section("20 · Suspension Expiry (expire_suspensions)");
  const userIds: string[] = [];
  try {
    await runSuspensionExpiry(u, userIds);
  } finally {
    // Deleting an account deletes its suspensions, but only blanks out the user
    // in the audit log, so remove those rows first.
    const { error: auditErr } = await admin
      .from("audit_log")
      .delete()
      .in("target_user_id", userIds);
    const deletions = await Promise.all(
      userIds.map((id) => admin.auth.admin.deleteUser(id)),
    );
    const cleanupErr = auditErr ?? deletions.find((d) => d.error)?.error;
    assert(!cleanupErr, "Throwaway accounts are deleted", cleanupErr?.message);
  }
}

async function runSuspensionExpiry(
  u: Record<string, UserHandle>,
  userIds: string[],
) {
  const createStudent = async (label: string): Promise<string> => {
    const email = `suspension.${crypto.randomUUID().slice(0, 8)}@mail.utoronto.ca`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: "testpassword123",
      email_confirm: true,
    });
    if (error || !data.user) {
      throw new Error(`Could not create account (${label}): ${error?.message}`);
    }
    userIds.push(data.user.id);
    const { error: profileErr } = await admin.from("users").insert({
      id: data.user.id,
      email,
      first_name: "Suspension",
      last_name: label,
      gender: "Prefer not to say",
    });
    if (profileErr) {
      throw new Error(`Could not create profile (${label}): ${profileErr.message}`);
    }
    return data.user.id;
  };

  const suspend = async (userId: string, reason: string, endsAt: string | null) => {
    const { error } = await admin
      .from("suspensions")
      .insert({ user_id: userId, reason, ends_at: endsAt });
    if (error) throw new Error(`Could not suspend (${reason}): ${error.message}`);
  };

  const readUser = async (userId: string) => {
    const { data } = await admin
      .from("users")
      .select("is_suspended, suspended_until")
      .eq("id", userId)
      .single();
    return data;
  };

  const readStatus = async (userId: string, reason: string) => {
    const { data } = await admin
      .from("suspensions")
      .select("status")
      .eq("user_id", userId)
      .eq("reason", reason)
      .single();
    return data?.status;
  };

  // ── The REVOKE: only pg_cron (postgres) and the service role may run it ──
  const anonClient = createClient(LOCAL_URL, ANON_KEY, {
    auth: { persistSession: false },
  });
  const [asStudent, asAnon] = await Promise.all([
    u.bob.client.rpc("expire_suspensions"),
    anonClient.rpc("expire_suspensions"),
  ]);
  // Check the message, not just the code: without the REVOKE, the call would
  // still fail with the same code when the function tried to update a table.
  const DENIED = "permission denied for function expire_suspensions";
  assert(
    asStudent.error?.message === DENIED,
    "Student cannot call expire_suspensions()",
    asStudent.error?.message ?? "call succeeded",
  );
  assert(
    asAnon.error?.message === DENIED,
    "Signed-out visitor cannot call expire_suspensions()",
    asAnon.error?.message ?? "call succeeded",
  );

  // ── Setup ──
  const [ended, future7Days, banned, bannedThenShort, flagOnly] =
    await Promise.all(
      ["Ended", "Future", "Banned", "BannedThenShort", "FlagOnly"].map(
        createStudent,
      ),
    );
  const aMinuteAgo = secondsFromNow(-60);

  await suspend(ended, "ended", aMinuteAgo);
  await suspend(future7Days, "future", future(24 * 7));
  await suspend(banned, "ban", null);
  // The short one comes second, so it overwrites the ban's empty end date.
  await suspend(bannedThenShort, "ban", null);
  await suspend(bannedThenShort, "short", aMinuteAgo);
  // Flagged by hand, without a suspensions row.
  const { error: flagErr } = await admin
    .from("users")
    .update({ is_suspended: true })
    .eq("id", flagOnly);
  assert(!flagErr, "Setup: account flagged by hand", flagErr?.message);

  const before = await Promise.all(userIds.map(readUser));
  assert(
    before.every((user) => user?.is_suspended === true),
    "Setup: all five accounts start out suspended",
    JSON.stringify(before),
  );
  const futureBefore = await readUser(future7Days);

  const { error: expireErr } = await admin.rpc("expire_suspensions");
  assert(
    !expireErr,
    "Service role can call expire_suspensions()",
    expireErr?.message,
  );

  // ── Ended ──
  const endedAfter = await readUser(ended);
  assert(
    endedAfter?.is_suspended === false,
    "Ended suspension → account unlocked",
    JSON.stringify(endedAfter),
  );
  assert(
    endedAfter?.suspended_until === null,
    "Ended suspension → suspended_until cleared",
    JSON.stringify(endedAfter),
  );
  const endedStatus = await readStatus(ended, "ended");
  assert(
    endedStatus === "expired",
    "Ended suspension → row marked expired",
    `got ${endedStatus}`,
  );

  // ── Not over yet ──
  const futureAfter = await readUser(future7Days);
  const futureStatus = await readStatus(future7Days, "future");
  assert(
    futureAfter?.is_suspended === true &&
      futureAfter.suspended_until === futureBefore?.suspended_until &&
      futureStatus === "active",
    "Suspension that hasn't ended is untouched",
    `${JSON.stringify(futureAfter)}, row ${futureStatus}`,
  );

  // ── Permanent ──
  const bannedAfter = await readUser(banned);
  const bannedStatus = await readStatus(banned, "ban");
  assert(
    bannedAfter?.is_suspended === true && bannedStatus === "active",
    "Permanent ban is untouched",
    `${JSON.stringify(bannedAfter)}, row ${bannedStatus}`,
  );

  // ── Permanent, then a short one that ended ──
  // Run again first: the short row is already expired by now, and cron will
  // keep running for as long as the ban lasts.
  const { error: repeatErr } = await admin.rpc("expire_suspensions");
  assert(!repeatErr, "Setup: second run", repeatErr?.message);
  const stillBanned = await readUser(bannedThenShort);
  assert(
    stillBanned?.is_suspended === true,
    "Permanent ban survives a later suspension that ended",
    JSON.stringify(stillBanned),
  );
  const banStatus = await readStatus(bannedThenShort, "ban");
  const shortStatus = await readStatus(bannedThenShort, "short");
  assert(
    banStatus === "active" && shortStatus === "expired",
    "Only the ended one of the two rows is marked expired",
    `ban ${banStatus}, short ${shortStatus}`,
  );

  // ── Flagged without a suspensions row ──
  const flagOnlyAfter = await readUser(flagOnly);
  assert(
    flagOnlyAfter?.is_suspended === true,
    "Account flagged by hand, with no end date, stays locked",
    JSON.stringify(flagOnlyAfter),
  );
}

// ─── Entry point ─────────────────────────────────────────────────────────────

async function main() {
  console.log("\n╔══════════════════════════════════════════╗");
  console.log("║   StudyMeet — Database Test Suite       ║");
  console.log("╚══════════════════════════════════════════╝");

   try {
    await initializeCourseIds();
  } catch (error) {
    console.error("Failed to initialize course IDs:", error);
    process.exit(1);
  }

  const { data: originalSettings, error: settingsError } = await admin
    .from("app_settings")
    .select(
      "n_host_cap, n_total_cap, chat_grace_period_days, n_session_length_cap, n_session_booking_window_months, n_session_total_stops_cap",
    )
    .eq("id", 1)
    .single();

  if (settingsError || !originalSettings) {
    throw new Error(
      `Could not snapshot database settings: ${settingsError?.message ?? "No app_settings row found"}`,
    );
  }

  console.log("\n  Signing in as all test users...");
  let u: Record<string, UserHandle>;
  try {
    const [alice, bob, carol, dana, sam] = await Promise.all([
      signInAs("alice.admin@mail.utoronto.ca"),
      signInAs("bob.male@mail.utoronto.ca"),
      signInAs("carol.female@mail.utoronto.ca"),
      signInAs("dana.female2@mail.utoronto.ca"),
      signInAs("sam.prefernot@mail.utoronto.ca"),
    ]);
    u = { alice, bob, carol, dana, sam };
    console.log("  ✓ All users authenticated\n");
    // Raise caps to 99 so setup sessions across groups don't interfere.
    // testHostCap explicitly sets cap to 2 for its own isolated test.
    await admin
      .from("app_settings")
      .update({ n_host_cap: 99, n_total_cap: 99 })
      .eq("id", 1);
    console.log("  ✓ Caps raised to 99 for test isolation\n");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`\n  ✗ Could not sign in: ${message}`);
    console.error(
      "  → Run `npx supabase db reset && npm run seed:users` first.\n",
    );
    process.exit(1);
  }

  try {
    await testRLSVisibility(u);
    await testSessionCreation(u);
    await testSessionLengthCap(u);
    await testSessionBookingWindow(u);
    await testSessionTotalSpotsCap(u);
    await testHostCap(u);
    await testScheduleOverlap(u);
    await testJoinSession(u);
    await testConcurrentJoins(u);
    await testMemberDeparture(u);
    await testCancellationProtection(u);
    await testSuspension(u);
    await testAdminAccess(u);
    await testChatGracePeriod(u);
    await testCourseLimits(u);
    await testHostGenderEligibility(u);
    await testUserWriteLockdown(u);
    await testSessionExpiry(u);
    await testSessionHostName(u);
    await testBookingDetails(u);
    await testSessionExists(u);
    await testFeedback(u);
    await testSuspensionExpiry(u);
  } finally {
    const { error: settingsRestoreError } = await admin
      .from("app_settings")
      .update(originalSettings)
      .eq("id", 1);
    assert(
      !settingsRestoreError,
      "Original database settings are restored",
      settingsRestoreError?.message,
    );

    process.stdout.write("\n  Cleaning up test data...");
    await cleanup();
    console.log(" done");
  }

  const total = passed + failed;
  console.log("\n╔══════════════════════════════════════════╗");
  console.log(
    `║  ${passed}/${total} passed   ${failed > 0 ? `(${failed} FAILED)` : "✓ all green"}`.padEnd(
      43,
    ) + "║",
  );
  console.log("╚══════════════════════════════════════════╝");

  if (failures.length > 0) {
    console.log("\n  Failed tests:");
    failures.forEach((f) => console.log(`    ✗  ${f}`));
    console.log("");
  }

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("\nUnexpected error:", err);
  process.exit(1);
});
