"use client";

import { useRouter } from "next/navigation";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { addMonths, format, startOfToday } from "date-fns";
import { fromZonedTime } from "date-fns-tz";

import type { Course, NewSession } from "@/types";
import { useState } from "react";

import { Pattern, type SessionTimes } from "./time-picker";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import UTMBooking from "./utm-booking";
import { createClient } from "@/lib/supabase/client";
import { Spinner } from "@/components/ui/spinner";
import {
  GENDER_PREFRENCES_LABELS,
  type GenderPreference,
} from "@/lib/constants";
import {
  mapCreateSessionError,
  type SessionFormError,
  type SessionFormField,
} from "@/lib/db-errors";

const MAX_DESCRIPTION_LENGTH = 200;

interface CourseListProps {
  courses: Course[];
  /** Only the preferences this host is allowed to pick. */
  genderOptions: GenderPreference[];
  session_length_cap: number;
  session_booking_window_months: number;
  session_spots_total_cap: number;
}

export default function CreateSessionForm({
  courses,
  genderOptions,
  session_length_cap,
  session_booking_window_months,
  session_spots_total_cap,
}: CourseListProps) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [date, setDate] = useState<Date>();
  const [times, setTimes] = useState<SessionTimes>({
    start: "09:00",
    end: "10:00",
  });
  const latestBookingDate = addMonths(
    new Date(),
    session_booking_window_months,
  );
  const [spotsTotal, setSpotsTotal] = useState(2);
  const [utmBooking, setUtmBooking] = useState(false);
  const [loading, setLoading] = useState(false);
  // One error at a time: the database stops at the first rule that fails, so
  // there is never more than one to show. field: null means form-level.
  const [formError, setFormError] = useState<SessionFormError | null>(null);

  /** The message to show under this field, or null if the error is elsewhere. */
  const errorFor = (field: SessionFormField) =>
    formError?.field === field ? formError.message : null;

  /** Clears the error once the student edits a field it points at. */
  const clearErrorOn = (...fields: SessionFormField[]) =>
    setFormError((current) =>
      current?.field && fields.includes(current.field) ? null : current,
    );

  const startsAt =
    date && times.start
      ? fromZonedTime(
          `${format(date, "yyyy-MM-dd")}T${times.start}`,
          "America/Toronto",
        ).toISOString()
      : "";

  const endsAt =
    date && times.end
      ? fromZonedTime(
          `${format(date, "yyyy-MM-dd")}T${times.end}`,
          "America/Toronto",
        ).toISOString()
      : "";

  async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    // The date picker and time picker use React state, so their values won’t appear in FormData by themselves.
    // This check makes sure they’ve been chosen before you send the form.
    if (!date) {
      setFormError({ field: "date", message: "Pick a date for the session." });
      return;
    }
    if (!times.start || !times.end) {
      setFormError({ field: "time", message: "Pick a start and an end time." });
      return;
    }
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const form_booking_name = utmBooking ? formData.get("booking_name") : null;
    const form_booking_building = utmBooking
      ? formData.get("booking_building")
      : null;
    const form_booking_room = utmBooking ? formData.get("booking_room") : null;

    const supabase = createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setFormError({
        field: null,
        message: "Error retrieving user information. Please try again.",
      });
      setLoading(false);
      return;
    }

    // FormData values are untyped, so the casts below only tell TypeScript what
    // the inputs offer. The database still validates every value.
    const sessionData: NewSession = {
      title: formData.get("title") as string,
      course_id: formData.get("course_id") as string,
      gender_preference: formData.get(
        "gender_preference",
      ) as NewSession["gender_preference"],
      note: formData.get("note") as string,
      location: formData.get("location") as string,
      starts_at: startsAt,
      ends_at: endsAt,
      spots_total: spotsTotal,
      utm_booking_included: utmBooking,
      booking_name: form_booking_name as string | null,
      booking_building:
        form_booking_building as NewSession["booking_building"],
      booking_room: form_booking_room as string | null,
      host_id: user.id,
    };

    const { data, error } = await supabase.from("study_sessions").insert(sessionData).select("id").single();

    if (error) {
      // Keep logging the raw error: the mapped message hides the real cause.
      console.error("Error creating session:", error);
      setFormError(mapCreateSessionError(error));
      setLoading(false);
      return;
    }

    router.replace(`/sessions/${data.id}`);
  }

  return (
    <form className="w-full space-y-6" onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-4">
        <Field data-invalid={!!errorFor("title")}>
          <FieldLabel htmlFor="session_title">
            Session Title <span className="text-destructive">*</span>
          </FieldLabel>
          <Input
            id="session_title"
            name="title"
            required
            aria-invalid={!!errorFor("title")}
            onChange={() => clearErrorOn("title")}
          />
          <FieldError>{errorFor("title")}</FieldError>
        </Field>
        <Field data-invalid={!!errorFor("gender_preference")}>
          <FieldLabel htmlFor="gender_preference">
            Gender Preference <span className="text-destructive">*</span>
          </FieldLabel>
          <Select
            required
            id="gender_preference"
            name="gender_preference"
            items={GENDER_PREFRENCES_LABELS}
            // With a single option there is nothing to choose, so preselect it.
            defaultValue={genderOptions.length === 1 ? genderOptions[0] : null}
            onValueChange={() => clearErrorOn("gender_preference")}
          >
            <SelectTrigger aria-invalid={!!errorFor("gender_preference")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {genderOptions.map((value) => (
                <SelectItem key={value} value={value}>
                  {GENDER_PREFRENCES_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError>{errorFor("gender_preference")}</FieldError>
        </Field>
      </div>
      <Field data-invalid={!!errorFor("course_id")}>
        <FieldLabel htmlFor="course_id">Session course</FieldLabel>
        <Select
          required
          id="course_id"
          name="course_id"
          items={courses.map((course) => ({
            value: course.id,
            label: `${course.course_code}`,
          }))}
          onValueChange={() => clearErrorOn("course_id")}
        >
          <SelectTrigger aria-invalid={!!errorFor("course_id")}>
            <SelectValue placeholder="Select a course" />
          </SelectTrigger>
          <SelectContent>
            {courses.map((course) => (
              <SelectItem key={course.course_code} value={course.id}>
                {/* SelectItem is nowrap; long titles must wrap on phones. */}
                <span className="whitespace-normal">
                  <strong>{course.course_code}</strong> - {course.course_title}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError>{errorFor("course_id")}</FieldError>
      </Field>
      <Field>
        <FieldLabel>Description</FieldLabel>
        <Textarea
          id="note"
          name="note"
          className="resize-none"
          maxLength={MAX_DESCRIPTION_LENGTH}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>
            {text.length >= MAX_DESCRIPTION_LENGTH
              ? "Maximum limit reached"
              : ""}
          </span>
          <span
            className={
              text.length === MAX_DESCRIPTION_LENGTH
                ? "text-destructive font-medium"
                : ""
            }
          >
            {text.length}/{MAX_DESCRIPTION_LENGTH}
          </span>
        </div>
      </Field>
      <Field data-invalid={!!errorFor("date")}>
        <FieldLabel htmlFor="date-picker-simple">Date</FieldLabel>
        <Popover>
          <PopoverTrigger
            render={
              <Button
                variant="outline"
                id="date-picker-simple"
                className="justify-start font-normal"
                aria-invalid={!!errorFor("date")}
              >
                {date ? format(date, "PPP") : <span>Pick a date</span>}
              </Button>
            }
          />
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              disabled={[
                { before: startOfToday() },
                { after: latestBookingDate },
              ]}
              selected={date}
              onSelect={(nextDate) => {
                setDate(nextDate);
                // A new day can also fix a time error (overlap, past start).
                clearErrorOn("date", "time");
              }}
              defaultMonth={date}
            />
          </PopoverContent>
        </Popover>
        <FieldError>{errorFor("date")}</FieldError>
      </Field>
      <Field data-invalid={!!errorFor("time")}>
        <Pattern
          selectedDate={date}
          sessionLengthCap={session_length_cap}
          sessionBookingWindowMonths={session_booking_window_months}
          times={times}
          onTimesChange={(nextTimes) => {
            setTimes(nextTimes);
            clearErrorOn("time");
          }}
        />
        <FieldError>{errorFor("time")}</FieldError>
      </Field>

      <Field data-invalid={!!errorFor("spots_total")}>
        <div className="grid w-full gap-3">
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor="spots_total">Total Spots</FieldLabel>
            <span className="text-sm text-muted-foreground">
              {spotsTotal} / {session_spots_total_cap}
            </span>
          </div>
          <Slider
            id="spots_total"
            name="spots_total"
            defaultValue={[2]}
            value={[spotsTotal ?? 0]}
            onValueChange={(value: any) => {
              setSpotsTotal(value[0]);
              clearErrorOn("spots_total");
            }}
            min={2}
            max={session_spots_total_cap}
            step={1}
          />
          <FieldError>{errorFor("spots_total")}</FieldError>
        </div>
      </Field>
      <Field>
        <FieldLabel htmlFor="location">Location</FieldLabel>
        <Input
          id="location"
          name="location"
          placeholder="Enter location"
          required
        />
      </Field>
      {/* React's onChange bubbles, so typing in any booking input inside
          clears a booking error without UTMBooking needing to know about it. */}
      <div onChange={() => clearErrorOn("booking")}>
        <UTMBooking
          utmBooking={utmBooking}
          setUtmBooking={(value) => {
            setUtmBooking(value);
            clearErrorOn("booking");
          }}
        />
        <FieldError className="mt-2">{errorFor("booking")}</FieldError>
      </div>
      {/* Shown next to the button for every error: a field error may be
          scrolled out of view, so the student still needs to see that
          something went wrong and where to look. */}
      {formError && (
        <FieldError>
          {formError.field === null
            ? formError.message
            : "Fix the highlighted field above, then submit again."}
        </FieldError>
      )}
      <Field>
        {loading ? (
          <Button variant="secondary" className="w-full" disabled>
            Loading
            <Spinner data-icon="inline-start" />
          </Button>
        ) : (
          <Button type="submit" className="w-full">
            Submit
          </Button>
        )}
      </Field>
    </form>
  );
}
