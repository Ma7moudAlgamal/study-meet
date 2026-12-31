"use server";

import { createClient } from "@/lib/supabase/server";
import { mapFeedbackError } from "@/lib/db-errors";
import type { FeedbackType } from "@/lib/constants";

type SubmitFeedbackResult = { ok: true } | { ok: false; message: string };

export async function submitFeedback(
  type: FeedbackType,
  message: string,
): Promise<SubmitFeedbackResult> {
  // The database only catches spaces, not blank lines, so trim here too.
  const trimmed = message.trim();
  if (!trimmed) {
    return { ok: false, message: "Write a message first." };
  }

  const supabase = await createClient();

  // Only these two columns: the database fills in who sent it and when, and
  // rejects any request that tries to set them. Don't add .select() either,
  // because students can't read this table and the whole insert would fail.
  const { error } = await supabase
    .from("feedback")
    .insert({ type, message: trimmed });

  if (error) {
    console.error("Failed to submit feedback", error);
    return { ok: false, message: mapFeedbackError(error) };
  }

  return { ok: true };
}
