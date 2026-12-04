import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StudentPerformanceViewer } from "@/components/performance/student-performance-viewer";
import { Avatar } from "@/components/ui/avatar";
import { requirePageUser } from "@/lib/auth/session";
import { managedCourseIds } from "@/lib/course-access";
import { isObjectId } from "@/lib/validators";
import { Enrollment, User } from "@/models";
import { getPerformance } from "@/services/performance";

export const metadata: Metadata = { title: "Student performance" };

export default async function TeacherStudentDetail({ params }: { params: Promise<{ studentId: string }> }) {
  const user = await requirePageUser(["TEACHER"]);
  const { studentId } = await params;
  if (!isObjectId(studentId)) notFound();
  const courseIds = await managedCourseIds(user);
  // Teachers only see students enrolled in their own courses, and only those courses' data.
  if (!(await Enrollment.exists({ user: studentId, course: { $in: courseIds } }))) notFound();
  const [student, performance] = await Promise.all([
    User.findById(studentId).select("name email learnerId avatarUrl").lean(),
    getPerformance(studentId, { courseIds }),
  ]);
  if (!student) notFound();

  return (
    <>
      <Link href="/lms/teacher/students" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-text">
        <ArrowLeft className="size-4" aria-hidden /> All students
      </Link>
      <div className="mb-8 flex items-center gap-4">
        <Avatar name={student.name} src={student.avatarUrl} size="xl" />
        <div>
          <h1 className="font-serif text-4xl tracking-tight">{student.name}</h1>
          <p className="text-sm text-muted">
            <span className="font-mono">{student.learnerId}</span> · {student.email}
          </p>
        </div>
      </div>
      <StudentPerformanceViewer data={performance} />
    </>
  );
}
