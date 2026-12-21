"use client";

import { useRouter } from "next/navigation";

import {
  Field,
  FieldContent,
  FieldDescription,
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

import { Course } from "@/types";
import { useState } from "react";

import { Pattern, type SessionTimes } from "./time-picker";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import UTMBooking from "./utm-booking";
import { createClient } from "@/lib/supabase/client";
import { Spinner } from "@/components/ui/spinner";
import { GENDER_PREFRENCES_LABELS } from "@/lib/constants";

const MAX_DESCRIPTION_LENGTH = 200;

interface CourseListProps {
  courses: Course[];
  session_length_cap: number;
  session_booking_window_months: number;
  session_spots_total_cap: number;
}

export default function CreateSessionForm({
  courses,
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
  const [message, setMessage] = useState("");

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
    setMessage("");

    // The date picker and time picker use React state, so their values won’t appear in FormData by themselves.
    // This check makes sure they’ve been chosen before you send the form.
    if (!date || !times.start || !times.end) {
      setMessage("Please select a date and time for the session.");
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
      setMessage("Error retrieving user information. Please try again.");
      setLoading(false);
      return;
    }

    const sessionData = {
      title: formData.get("title") as string,
      course_id: formData.get("course_id") as string,
      gender_preference: formData.get("gender_preference") as string,
      note: formData.get("note") as string,
      location: formData.get("location") as string,
      starts_at: startsAt,
      ends_at: endsAt,
      spots_total: spotsTotal,
      utm_booking_included: utmBooking,
      booking_name: form_booking_name,
      booking_building: form_booking_building,
      booking_room: form_booking_room,
      host_id: user.id,
    };

    const { data, error } = await supabase.from("study_sessions").insert(sessionData).select("id").single();

    if (error) {
      console.error("Error creating session:", error);
      setMessage("Failed to create session. Please try again.");
      setLoading(false);
      return;
    }

    router.replace(`/sessions/${data.id}`);
  }

  return (
    <form
      className="w-full max-w-md space-y-4 overflow-hidden"
      onSubmit={handleSubmit}
    >
      <div className="grid gap-4 grid-cols-2">
        <Field>
          <FieldLabel htmlFor="session_title">
            Session Title <span className="text-destructive">*</span>
          </FieldLabel>
          <Input id="session_title" name="title" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="gender_preference">
            Gender Preference <span className="text-destructive">*</span>
          </FieldLabel>
          <Select
            required
            id="gender_preference"
            name="gender_preference"
            items={GENDER_PREFRENCES_LABELS}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(GENDER_PREFRENCES_LABELS).map(
                ([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ),
              )}
              
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="course_id">Session course</FieldLabel>
        <Select
          required
          id="course_id"
          name="course_id"
          items={courses.map((course) => ({
            value: course.id,
            label: `${course.course_code}`,
          }))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select a course" />
          </SelectTrigger>
          <SelectContent>
            {courses.map((course) => (
              <SelectItem key={course.course_code} value={course.id}>
                <strong>{course.course_code}</strong> - {course.course_title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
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
      <Field className="mx-auto">
        <FieldLabel htmlFor="date-picker-simple">Date</FieldLabel>
        <Popover>
          <PopoverTrigger
            render={
              <Button
                variant="outline"
                id="date-picker-simple"
                className="justify-start font-normal"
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
              onSelect={setDate}
              defaultMonth={date}
            />
          </PopoverContent>
        </Popover>
      </Field>
      <Field>
        <Pattern
          selectedDate={date}
          sessionLengthCap={session_length_cap}
          sessionBookingWindowMonths={session_booking_window_months}
          times={times}
          onTimesChange={setTimes}
        />
      </Field>

      <Field>
        <div className="mx-auto grid w-full max-w-xs gap-3">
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
            onValueChange={(value: any) => setSpotsTotal(value[0])}
            min={2}
            max={session_spots_total_cap}
            step={1}
          />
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
      <UTMBooking utmBooking={utmBooking} setUtmBooking={setUtmBooking} />
      {message && <p className="text-destructive text-sm mt-1">{message}</p>}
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
