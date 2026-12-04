import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { requirePageUser } from "@/lib/auth/session";
import { getRecentActivity } from "@/lib/queries/activity";
import { getStudentAssignments, getStudentCourses } from "@/lib/queries/student";
import { isObjectId } from "@/lib/validators";
import { User } from "@/models";
import { getPerformance } from "@/services/performance";
import { ChildTabs } from "./child-tabs";

export const metadata: Metadata = { title: "Child progress" };

export default async function ChildPage({ params }: { params: Promise<{ childId: string }> }) {
  const parent = await requirePageUser(["PARENT"]);
  const { childId } = await params;
  if (!isObjectId(childId) || !parent.parentOf.includes(childId)) notFound();

  const child = await User.findOne({ _id: childId, role: "STUDENT" }).select("name learnerId avatarUrl").lean();
  if (!child) notFound();
  const [courses, performance, assignments, activity] = await Promise.all([
    getStudentCourses(childId),
    getPerformance(childId),
    getStudentAssignments(childId),
    getRecentActivity(childId, 20),
  ]);

  return (
    <>
      <Link href="/lms/parent" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-text">
        <ArrowLeft className="size-4" aria-hidden /> All children
      </Link>
      <div className="mb-8 flex items-center gap-4">
        <Avatar name={child.name} src={child.avatarUrl} size="xl" />
        <div>
          <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">{child.name}</h1>
          <p className="font-mono text-sm text-muted">{child.learnerId}</p>
        </div>
      </div>
      <ChildTabs childId={childId} courses={courses} performance={performance} assignments={assignments} activity={activity} />
    </>
  );
}
