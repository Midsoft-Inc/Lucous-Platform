import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { StudentCalendar } from "./student-calendar";

export const metadata: Metadata = { title: "Calendar" };

export default function CalendarPage() {
  return (
    <>
      <PageHeader title="Calendar" description="Classes, events and assignment due dates across your courses." />
      <StudentCalendar />
    </>
  );
}
