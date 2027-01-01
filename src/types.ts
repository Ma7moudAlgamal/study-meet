import type { Database, Tables, TablesInsert } from "@/database.types";

/** The columns the create-session form sends to study_sessions. */
export type NewSession = TablesInsert<"study_sessions">;

/** How the viewer relates to a session. A host is also a member; host wins. */
export type SessionRelationship = "host" | "member" | "none";

/** What the session page's actions return: join, leave and cancel. */
export type SessionActionResult = { ok: true } | { ok: false; message: string };

export type SessionStatus = Tables<"study_sessions">["status"];

/**
 * What SessionCard needs. A query that selects at least these columns can pass
 * its rows straight in. No booking details: those belong on the session page.
 */
export type SessionCardData = Pick<
    Tables<"study_sessions">,
    | "id"
    | "title"
    | "status"
    | "starts_at"
    | "ends_at"
    | "location"
    | "utm_booking_included"
    | "spots_remaining"
    | "spots_total"
    | "gender_preference"
    | "note"
> & {
    courses: Pick<Tables<"courses">, "course_code" | "course_title">;
};

/** What SessionDetails needs: the card's columns plus the booked building. */
export type SessionDetailsData = SessionCardData &
    Pick<Tables<"study_sessions">, "booking_building">;

/**
 * The members-only part of a booking. Students can't select these columns;
 * they come from get_session_booking().
 */
export type SessionBooking =
    Database["public"]["Functions"]["get_session_booking"]["Returns"][number];

export interface Course {
    id: string;
    course_code: string;
    course_title: string;
}
