"use client";

import { LearningCalendar } from "@/components/calendar/learning-calendar";

export function StudentCalendar() {
  return (
    <LearningCalendar
      endpoint="/api/student/calendar"
      assignmentHref={(item) =>
        item.kind === "assignment" ? "/lms/student/assignments" : item.kind === "test" ? `/lms/student/learn/${item.courseId}?lesson=${item.lessonId}` : null
      }
    />
  );
}
