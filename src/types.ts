import type { Tables, TablesInsert } from "@/database.types";

/** The columns the create-session form sends to study_sessions. */
export type NewSession = TablesInsert<"study_sessions">;

export type SessionStatus = Tables<"study_sessions">["status"];

/**
 * One session as the feed query returns it. Only what a session card needs:
 * no booking details, which belong on the session page.
 */
export type FeedSession = Pick<
    Tables<"study_sessions">,
    | "id"
    | "title"
    | "host_id"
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