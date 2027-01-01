"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import type { Course } from "@/types";

const ALL = "all";

type CourseFilterProps = {
  /** Only the student's own courses, never the full catalog (PRD §3.3). */
  courses: Course[];
  /** The course code in the URL, or null for all courses. */
  selected: string | null;
};

// The filter lives in the URL (/feed?course=CSC207H5), not in React state, so
// it survives a refresh and the server does the filtering.
export function CourseFilter({ courses, selected }: CourseFilterProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  // Shows the new choice at once instead of after the server responds.
  const [value, setValue] = useOptimistic(selected ?? ALL);

  const items = [
    { value: ALL, label: "All my courses" },
    ...courses.map((c) => ({ value: c.course_code, label: c.course_code })),
  ];

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 sm:flex-none">
      <Select
        items={items}
        value={value}
        onValueChange={(next) => {
          const course = next ?? ALL;
          startTransition(() => {
            setValue(course);
            router.replace(
              course === ALL
                ? "/feed"
                : `/feed?course=${encodeURIComponent(course)}`,
            );
          });
        }}
      >
        <SelectTrigger
          aria-label="Filter by course"
          className="w-full bg-background shadow-none sm:w-66 pointer-coarse:data-[size=default]:h-11"
        >
          <span className="font-medium">Course</span>
          <SelectValue className="text-muted-foreground" />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} align="start">
          <SelectItem value={ALL} className="pointer-coarse:py-3">All my courses</SelectItem>
          {courses.map((course) => (
            <SelectItem
              key={course.id}
              value={course.course_code}
              className="pointer-coarse:py-3"
            >
              {/* SelectItem is nowrap; long titles must wrap on phones. */}
              <span className="whitespace-normal">
                <strong>{course.course_code}</strong> - {course.course_title}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isPending && <Spinner className="size-4 text-muted-foreground" />}
    </div>
  );
}
