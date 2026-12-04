import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { TeacherCalendar } from "./teacher-calendar";

export const metadata: Metadata = { title: "Calendar" };

export default function TeacherCalendarPage() {
  return (
    <>
      <PageHeader title="Calendar" description="Events and assignment due dates across your courses. Add events from each course's builder." />
      <TeacherCalendar />
    </>
  );
}
