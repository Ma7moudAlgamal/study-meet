import { Location01Icon, Video01Icon } from "@hugeicons/core-free-icons";

// Location is free text, so this only picks an icon. Never use it for logic.
const LOOKS_ONLINE = /\b(online|zoom|teams|discord|google meet)\b|https?:\/\//i;

export function getLocationIcon(location: string) {
  return LOOKS_ONLINE.test(location) ? Video01Icon : Location01Icon;
}

/**
 * The location as a link, or null if it isn't exactly one web address.
 *
 * Hosts can type anything here, so only http(s) is allowed: a "javascript:"
 * link would run the host's code in the browser of whoever clicks it.
 */
export function getLocationUrl(location: string): string | null {
  const text = location.trim();
  return /^https?:\/\/\S+$/i.test(text) && URL.canParse(text) ? text : null;
}
