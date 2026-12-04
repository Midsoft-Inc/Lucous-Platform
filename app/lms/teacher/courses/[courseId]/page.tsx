import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CourseBuilder } from "@/components/builder/course-builder";
import { requirePageUser } from "@/lib/auth/session";
import { getBuilderData } from "@/lib/queries/teacher";
import { isObjectId } from "@/lib/validators";

export const metadata: Metadata = { title: "Course builder" };

export default async function TeacherCourseBuilderPage({ params }: { params: Promise<{ courseId: string }> }) {
  const user = await requirePageUser(["TEACHER"]);
  const { courseId } = await params;
  if (!isObjectId(courseId)) notFound();
  const data = await getBuilderData(courseId, user);
  if (!data) notFound();
  return <CourseBuilder data={data} backHref="/lms/teacher/courses" />;
}
