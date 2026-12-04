import type { Metadata } from "next";
import { PageHeader } from "@/components/dashboard/page-header";
import { requirePageUser } from "@/lib/auth/session";
import { getPerformance } from "@/services/performance";
import { StudentPerformance } from "./student-performance";

export const metadata: Metadata = { title: "My performance" };

export default async function PerformancePage() {
  const user = await requirePageUser(["STUDENT"]);
  const data = await getPerformance(user.id);
  return (
    <>
      <PageHeader title="My performance" description="See how you're doing by course, level and topic — and what to revise next." />
      <StudentPerformance data={data} />
    </>
  );
}
