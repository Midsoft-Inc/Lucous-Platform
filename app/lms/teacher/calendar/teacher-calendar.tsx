"use client";

import { LearningCalendar } from "@/components/calendar/learning-calendar";

export function TeacherCalendar() {
  return <LearningCalendar endpoint="/api/teacher/calendar" assignmentHref={(i) => (i.kind === "assignment" ? "/lms/teacher/grading" : null)} />;
}
