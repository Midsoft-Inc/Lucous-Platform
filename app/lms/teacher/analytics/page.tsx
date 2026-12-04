import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { requirePageUser } from "@/lib/auth/session";
import { getTeacherAnalytics } from "@/lib/queries/teacher";
import { AnalyticsView } from "./analytics-view";

export const metadata: Metadata = { title: "Analytics" };

export default async function TeacherAnalyticsPage() {
  const user = await requirePageUser(["TEACHER"]);
  const data = await getTeacherAnalytics(user);
  return (
    <>
      <PageHeader title="Analytics" description="Enrolments, completion, scores and the topics learners find hardest." />
      <AnalyticsView data={data} />
    </>
  );
}
