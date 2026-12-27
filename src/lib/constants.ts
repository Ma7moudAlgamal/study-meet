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
