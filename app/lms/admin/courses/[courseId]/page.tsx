import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CourseBuilder } from "@/components/builder/course-builder";
import { requirePageUser } from "@/lib/auth/session";
import { getBuilderData } from "@/lib/queries/teacher";
import { isObjectId } from "@/lib/validators";

export const metadata: Metadata = { title: "Edit course" };

export default async function AdminCourseBuilderPage({ params }: { params: Promise<{ courseId: string }> }) {
  const admin = await requirePageUser(["ADMIN"]);
  const { courseId } = await params;
  if (!isObjectId(courseId)) notFound();
  const data = await getBuilderData(courseId, admin);
  if (!data) notFound();
  return <CourseBuilder data={data} isAdmin backHref="/lms/admin/courses" />;
}
