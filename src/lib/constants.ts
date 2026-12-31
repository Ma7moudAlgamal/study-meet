import type { Database } from "@/database.types";

export const GENDER_PREFRENCES = ["open_to_all", "men_only", "women_only"] as const;
export type GenderPreference = (typeof GENDER_PREFRENCES)[number];
export const GENDER_PREFRENCES_LABELS = {
    open_to_all: "Open to All",
    men_only: "Men Only",
    women_only: "Women Only",
} satisfies Record<GenderPreference, string>;

/**
 * The gender preferences this host may choose for a session. Convenience only:
 * the enforce_host_gender_eligibility trigger is the real gate.
 *
 * Like the trigger, a gendered option needs an explicit match, so "Prefer not
 * to say" (or a missing gender) only gets "Open to All".
 */
export function getHostGenderOptions(
    gender: string | null | undefined,
): GenderPreference[] {
    if (gender === "Male") return ["open_to_all", "men_only"];
    if (gender === "Female") return ["open_to_all", "women_only"];
    return ["open_to_all"];
}

export type FeedbackType = Database["public"]["Enums"]["feedback_type"];

/** The order they appear in the feedback form. */
export const FEEDBACK_TYPES: FeedbackType[] = ["bug", "behaviour", "other"];

export const FEEDBACK_TYPE_LABELS: Record<FeedbackType, string> = {
    bug: "Something isn't working",
    behaviour: "Someone's behaviour",
    other: "Something else",
};

/** What to write, shown above the message box once a type is picked. */
export const FEEDBACK_TYPE_HINTS: Record<FeedbackType, string> = {
    bug: "What were you doing, on which page, and what happened instead?",
    behaviour: "Who was it, which session was it in, and what happened?",
    other: "An idea, a question, or anything else.",
};

/** Same limit as the CHECK constraint on feedback.message. */
export const FEEDBACK_MAX_LENGTH = 2000;
