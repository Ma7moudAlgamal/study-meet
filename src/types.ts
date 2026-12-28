import type { Tables, TablesInsert } from "@/database.types";

/** The columns the create-session form sends to study_sessions. */
export type NewSession = TablesInsert<"study_sessions">;

/** How the viewer relates to a session. A host is also a member; host wins. */
export type SessionRelationship = "host" | "member" | "none";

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

export interface Course {
    id: string;
    course_code: string;
    course_title: string;
}