/**
 * Translates a database error from creating a study session into a sentence a
 * student can act on, plus the form field it belongs to.
 *
 * Why match on message text: the triggers don't give each rule its own error
 * code. Most RAISE EXCEPTIONs arrive as P0001, and the newer ones as 23514
 * (check_violation), the same code a real CHECK constraint produces. So the
 * message is the only thing that identifies the rule.
 *
 * The cost: these prefixes are coupled to the wording in the migrations. If a
 * migration rewords a message, its rule stops matching and the student gets
 * FALLBACK_MESSAGE instead. Nothing breaks, the message just gets vaguer. So
 * when you change a RAISE EXCEPTION on study_sessions, update its prefix here.
 *
 * This file has no React in it on purpose, so it can be tested without a browser.
 */

/** Where a message should appear in the create-session form. */
export type SessionFormField =
  | "title"
  | "gender_preference"
  | "course_id"
  | "date"
  | "time"
  | "spots_total"
  | "booking";

export type SessionFormError = {
  /** The field to show the message under, or null for a form-level message. */
  field: SessionFormField | null;
  message: string;
};

/**
 * The parts of a Supabase error this file reads. A PostgrestError has both,
 * but anything with a message works, which keeps this easy to test.
 */
type DbError = { message: string; code?: string | null };

type Rule = {
  /** The start of the database message. Never the end: the end may hold a number. */
  prefix: string;
  field: SessionFormField | null;
  /** Fixed text, or a function that builds the text from the database message. */
  message: string | ((dbMessage: string) => string);
};

export const FALLBACK_MESSAGE =
  "Something went wrong creating your session. Please try again.";

/** Postgres code for "insufficient privilege": here, the RLS insert policy said no. */
const RLS_DENIED = "42501";

/**
 * Builds a sentence around the number inside a database message, e.g. the 3 in
 * "Session duration cannot exceed 3 hours.". The number comes from the error
 * rather than the form's props on purpose: these errors mostly happen when an
 * admin changed the setting after the page loaded, so the props are out of
 * date and the error has the current value.
 *
 * If the number is missing (the wording changed), `withoutNumber` is used
 * instead of showing "at most undefined hours".
 */
function withNumber(
  dbMessage: string,
  build: (n: number) => string,
  withoutNumber: string,
): string {
  const match = dbMessage.match(/\d+/);
  return match ? build(Number(match[0])) : withoutNumber;
}

/** "1 hour", "3 hours". */
function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

// Order matters only if two prefixes could match the same message. None of
// these can, but keep the more specific prefix first if you add one that does.
const CREATE_SESSION_RULES: Rule[] = [
  {
    // Passes the input's `required` check if the title is only spaces; the
    // trigger trims first.
    prefix: "Session title is required",
    field: "title",
    message: "Give your session a title.",
  },
  {
    // The calendar blocks past days, so this is today with a time that has
    // already passed, e.g. the form was left open past the chosen start.
    prefix: "Session start time must be strictly in the future",
    field: "time",
    message: "That start time has already passed. Pick a later time.",
  },
  {
    prefix: "Session duration cannot exceed",
    field: "time",
    message: (m) =>
      withNumber(
        m,
        (n) =>
          `Sessions can be at most ${plural(n, "hour")} long. Pick an earlier end time.`,
        "This session is too long. Pick an earlier end time.",
      ),
  },
  {
    prefix: "Session start time is outside the configured",
    field: "date",
    message: (m) =>
      withNumber(
        m,
        (n) =>
          `You can only schedule sessions up to ${plural(n, "month")} ahead. Pick an earlier date.`,
        "That date is too far ahead. Pick an earlier date.",
      ),
  },
  {
    prefix: "Session total spots cannot exceed",
    field: "spots_total",
    message: (m) =>
      withNumber(
        m,
        (n) =>
          `Sessions can have at most ${plural(n, "spot")}. Lower the number of spots.`,
        "That's too many spots. Lower the number of spots.",
      ),
  },
  {
    // The trigger checks all three fields together and doesn't say which was
    // empty, so the message goes on the booking section as a whole.
    prefix: "Booking name, exact room, and building are required",
    field: "booking",
    message:
      "Fill in the booking name, room and building, or turn off UTM booking.",
  },
  {
    // The course list loaded with the page; the student dropped this course
    // somewhere else since. The dropdown is out of date, hence "refresh".
    prefix: "A session may only be created for a course the host",
    field: "course_id",
    message:
      "You're no longer enrolled in this course. Refresh the page and pick one of your current courses.",
  },
  {
    // Reached by male AND "Prefer not to say" hosts. "Open to all" is the one
    // option every host may pick, so it's the only advice that's always right.
    prefix: "Only female users can host a women-only session",
    field: "gender_preference",
    message: 'Only women can host women-only sessions. Choose "Open to all" instead.',
  },
  {
    prefix: "Only male users can host a men-only session",
    field: "gender_preference",
    message: 'Only men can host men-only sessions. Choose "Open to all" instead.',
  },
  {
    // The overlap check counts joined sessions too, not just hosted ones,
    // hence "in a session" rather than "hosting a session".
    prefix: "Schedule conflict",
    field: "time",
    message:
      "You're already in a session at this time. Pick a time that doesn't overlap.",
  },
  {
    // Form-level: no field in this form can fix it. No number: the message
    // doesn't include the cap, and the form doesn't know it. "Cancel one" isn't
    // offered because cancellation protection blocks it once anyone has joined.
    prefix: "User has reached the maximum allowed host sessions cap",
    field: null,
    message:
      "You're already hosting as many sessions as you can. You can create a new one once one of them has ended.",
  },
  {
    // Counts joined sessions too, and a student can always leave one of those.
    prefix: "User has reached the maximum allowed total active sessions cap",
    field: null,
    message:
      "You're already in as many sessions as you can be (hosted and joined together). Leave one, or wait for one to end.",
  },
];

/**
 * Maps an error from inserting into study_sessions to a field and a sentence.
 * Anything unrecognized gets FALLBACK_MESSAGE with no field. That covers our
 * own bugs (a setting "not configured") and things the UI already prevents
 * (CHECK constraints), none of which the student can fix. Keep logging the
 * raw error where you call this, so you can still see the real cause.
 */
export function mapCreateSessionError(error: DbError): SessionFormError {
  // Matched on the code because the RLS message is generic. In practice this
  // is a suspended user; "try again" would fail for them forever.
  if (error.code === RLS_DENIED) {
    return {
      field: null,
      message:
        'Your account can\'t create sessions right now. If you think this is a mistake, use "Report a problem".',
    };
  }

  const rule = CREATE_SESSION_RULES.find((r) =>
    error.message.startsWith(r.prefix),
  );
  if (!rule) {
    return { field: null, message: FALLBACK_MESSAGE };
  }

  return {
    field: rule.field,
    message:
      typeof rule.message === "function"
        ? rule.message(error.message)
        : rule.message,
  };
}
