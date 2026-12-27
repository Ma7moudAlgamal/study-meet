"use client";

import { useEffect, useId, useState } from "react";
import {
  formatTimeValue,
  parseTimeValue,
  TimePicker,
} from "@/components/ui/time-picker";
import { addMonths } from "date-fns";

import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";

/* The range cannot cross midnight: the start stops at 23:30, so the shortest
   meeting still ends by 23:45, the last 15-minute slot of the day. */
const STEP = 15;
const LATEST_START = 23 * 60 + 30;
const LATEST_END = 23 * 60 + 45;

/* Minutes since midnight, both ways, through the picker's own value format. */
function toMinutes(value: string) {
  const time = parseTimeValue(value);
  return time ? time.hour * 60 + time.minute : 0;
}

function fromMinutes(minutes: number) {
  return formatTimeValue({
    hour: Math.floor(minutes / 60),
    minute: minutes % 60,
    second: 0,
  });
}

function getEarliestStartMinutes(date: Date) {
  return (
    (Math.floor((date.getHours() * 60 + date.getMinutes()) / STEP) + 1) * STEP
  );
}

/* Plain text rather than Intl, so the server and the browser agree. */
function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export type SessionTimes = {
  start: string | null;
  end: string | null;
};

interface patternProps {
  selectedDate: Date | undefined;
  sessionLengthCap: number;
  sessionBookingWindowMonths: number;
  times: SessionTimes;
  onTimesChange: (nextTimes: SessionTimes) => void;
}

export function Pattern({
  selectedDate,
  sessionLengthCap,
  sessionBookingWindowMonths,
  times,
  onTimesChange,
}: patternProps) {
  const id = useId();
  const { start, end } = times;
  const [now, setNow] = useState(() => new Date());
  const latestBookingDate = addMonths(now, sessionBookingWindowMonths);
  const isToday = selectedDate
    ? selectedDate.toDateString() === now.toDateString()
    : false;
  const earliestStartMinutes = isToday
    ? getEarliestStartMinutes(now)
    : undefined;
  const hasAvailableTimeToday =
    earliestStartMinutes === undefined || earliestStartMinutes <= LATEST_START;
  const startMin =
    isToday && hasAvailableTimeToday && earliestStartMinutes !== undefined
      ? fromMinutes(earliestStartMinutes)
      : undefined;
  const isLastBookingDate =
    selectedDate !== undefined &&
    selectedDate.getFullYear() === latestBookingDate.getFullYear() &&
    selectedDate.getMonth() === latestBookingDate.getMonth() &&
    selectedDate.getDate() === latestBookingDate.getDate();
  const latestBookingStartMinutes = isLastBookingDate
    ? Math.floor(
        (latestBookingDate.getHours() * 60 + latestBookingDate.getMinutes()) /
          STEP,
      ) * STEP
    : LATEST_START;
  const hasAvailableStartTime =
    !isLastBookingDate ||
    latestBookingStartMinutes >= (earliestStartMinutes ?? 0);
  const startMax = fromMinutes(
    Math.min(LATEST_START, latestBookingStartMinutes),
  );
  const visibleStart =
    isToday &&
    start !== null &&
    earliestStartMinutes !== undefined &&
    toMinutes(start) < earliestStartMinutes
      ? null
      : start;
  const visibleEnd = visibleStart ? end : null;
  const endMax = visibleStart
    ? fromMinutes(
        Math.min(toMinutes(visibleStart) + sessionLengthCap * 60, LATEST_END),
      )
    : undefined;

  useEffect(() => {
    if (!isToday) return;

    const intervalId = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(intervalId);
  }, [isToday]);

  const changeStart = (next: string | null) => {
    const selectionTime = new Date();
    const selectedDateIsToday =
      selectedDate?.toDateString() === selectionTime.toDateString();
    const minimumAtSelection = selectedDateIsToday
      ? getEarliestStartMinutes(selectionTime)
      : undefined;

    if (
      next &&
      minimumAtSelection !== undefined &&
      (minimumAtSelection > LATEST_START ||
        toMinutes(next) < minimumAtSelection)
    ) {
      setNow(selectionTime);
      return;
    }

    // setStart(next);
    if (!next) {
      onTimesChange({ start: null, end: null });
      return;
    }

    if (!visibleEnd) {
      const nextEnd = fromMinutes(Math.min(toMinutes(next) + STEP, LATEST_END));

      onTimesChange({ start: next, end: nextEnd });
      return;
    }

    /* The end moves by the same amount, so the meeting keeps its length.
       After a Clear there is no old start to shift from, so the end is only
       pushed past the new start when it would otherwise sit before it. */
    const shift = visibleStart ? toMinutes(next) - toMinutes(visibleStart) : 0;
    const shifted = Math.max(
      toMinutes(visibleEnd) + shift,
      toMinutes(next) + STEP,
    );
    const nextEnd = fromMinutes(Math.min(shifted, LATEST_END));
    onTimesChange({ start: next, end: nextEnd });
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <FieldGroup className="grid grid-cols-2 gap-4">
        <Field>
          <FieldLabel id={`${id}-start-label`} htmlFor={`${id}-start`}>
            Start
          </FieldLabel>
          <TimePicker
            id={`${id}-start`}
            minuteStep={STEP}
            min={startMin}
            max={startMax}
            disabled={
              !selectedDate || !hasAvailableTimeToday || !hasAvailableStartTime
            }
            showNow={false}
            value={visibleStart}
            onValueChange={changeStart}
            aria-labelledby={`${id}-start-label`}
          />
        </Field>
        <Field>
          <FieldLabel id={`${id}-end-label`} htmlFor={`${id}-end`}>
            End
          </FieldLabel>
          {/* A `min` that follows the start disables every earlier slot, so
              the duration can never reach zero or go negative. */}
          <TimePicker
            id={`${id}-end`}
            minuteStep={STEP}
            disabled={!visibleStart}
            min={
              visibleStart
                ? fromMinutes(toMinutes(visibleStart) + STEP)
                : undefined
            }
            max={endMax}
            showNow={false}
            value={visibleEnd}
            onValueChange={(nextEnd) => onTimesChange({ start, end: nextEnd })}
            aria-labelledby={`${id}-end-label`}
          />
        </Field>
      </FieldGroup>
      {selectedDate && isToday && !hasAvailableTimeToday && (
        <p role="status" className="text-muted-foreground text-sm">
          No start times remain today. Choose a future date.
        </p>
      )}
      <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
        <p role="status" className="text-muted-foreground text-sm">
          {visibleStart && visibleEnd
            ? `Duration: ${formatDuration(toMinutes(visibleEnd) - toMinutes(visibleStart))}`
            : "Pick a start and an end time"}
        </p>
        <p className="text-muted-foreground text-sm">
          Maximum session length: {sessionLengthCap} h
        </p>
      </div>
    </div>
  );
}
