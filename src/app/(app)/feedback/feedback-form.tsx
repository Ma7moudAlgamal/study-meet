"use client";

import { useState, useTransition } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import {
  FEEDBACK_MAX_LENGTH,
  FEEDBACK_TYPES,
  FEEDBACK_TYPE_HINTS,
  FEEDBACK_TYPE_LABELS,
  type FeedbackType,
} from "@/lib/constants";
import { submitFeedback } from "./actions";

/**
 * The feedback form, without a page around it and without links to other pages,
 * so /suspended can use it too (TODO J3).
 */
export function FeedbackForm() {
  const [type, setType] = useState<FeedbackType | null>(null);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);
  const [isPending, startTransition] = useTransition();

  // onSubmit instead of <form action>: React resets a form after its action
  // runs, even when it failed, and the student would lose what they wrote.
  function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!type) return; // The select is required, so the browser stops this first.
    setErrorMessage(null);

    startTransition(async () => {
      let failure: string | null = null;
      try {
        const result = await submitFeedback(type, message);
        if (!result.ok) failure = result.message;
      } catch (error) {
        // The request itself failed, e.g. the student is offline.
        console.error("Feedback request failed:", error);
        failure =
          "We couldn't reach StudyMeet. Check your connection and try again.";
      }
      // After an await, updates need their own transition (see JoinPanel).
      startTransition(() => {
        setErrorMessage(failure);
        if (!failure) {
          setIsSent(true);
          setType(null);
          setMessage("");
        }
      });
    });
  }

  if (isSent) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl border p-5">
        <div role="status" className="flex gap-3">
          <HugeiconsIcon
            icon={CheckmarkCircle02Icon}
            strokeWidth={2}
            aria-hidden
            className="size-5 shrink-0 text-primary"
          />
          <div>
            <p className="font-medium">Thanks, we got your message</p>
            <p className="mt-1 text-sm text-muted-foreground">
              We read every one, but we may not be able to reply.
            </p>
          </div>
        </div>
        <Button variant="outline" onClick={() => setIsSent(false)}>
          Send another
        </Button>
      </div>
    );
  }

  return (
    <form className="w-full space-y-6" onSubmit={handleSubmit}>
      <Field>
        <FieldLabel htmlFor="feedback_type">What is it about?</FieldLabel>
        <Select
          required
          id="feedback_type"
          items={FEEDBACK_TYPE_LABELS}
          value={type}
          onValueChange={setType}
        >
          <SelectTrigger>
            <SelectValue placeholder="Choose one" />
          </SelectTrigger>
          <SelectContent>
            {FEEDBACK_TYPES.map((value) => (
              <SelectItem key={value} value={value}>
                {FEEDBACK_TYPE_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field>
        <FieldLabel htmlFor="feedback_message">Your message</FieldLabel>
        {type && (
          <FieldDescription id="feedback_hint">
            {FEEDBACK_TYPE_HINTS[type]}
          </FieldDescription>
        )}
        <Textarea
          id="feedback_message"
          required
          maxLength={FEEDBACK_MAX_LENGTH}
          aria-describedby={type ? "feedback_hint" : undefined}
          className="min-h-36"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
        />
        <p className="text-right text-xs text-muted-foreground">
          {message.length}/{FEEDBACK_MAX_LENGTH}
        </p>
      </Field>

      {errorMessage && (
        <p
          role="alert"
          className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {errorMessage}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        variant={isPending ? "secondary" : "default"}
        disabled={isPending}
        className="w-full rounded-lg font-semibold sm:w-auto sm:px-6"
      >
        {isPending && <Spinner data-icon="inline-start" />}
        {isPending ? "Sending…" : "Send"}
      </Button>
    </form>
  );
}
