export const GENDER_PREFRENCES = ["open_to_all", "men_only", "women_only"] as const;
export type GenderPreference = (typeof GENDER_PREFRENCES)[number];
export const GENDER_PREFRENCES_LABELS = {
    open_to_all: "Open to All",
    men_only: "Men Only",
    women_only: "Women Only",
} satisfies Record<GenderPreference, string>;