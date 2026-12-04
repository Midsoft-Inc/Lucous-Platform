import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StudentPerformanceViewer } from "@/components/performance/student-performance-viewer";
import { Avatar } from "@/components/ui/avatar";
import { requirePageUser } from "@/lib/auth/session";
import { isObjectId } from "@/lib/validators";
import { User } from "@/models";
import { getPerformance } from "@/services/performance";

export const metadata: Metadata = { title: "Student" };

export default async function AdminStudentPage({ params }: { params: Promise<{ userId: string }> }) {
  await requirePageUser(["ADMIN"]);
  const { userId } = await params;
  if (!isObjectId(userId)) notFound();
  const student = await User.findOne({ _id: userId, role: "STUDENT" }).select("name email learnerId avatarUrl").lean();
  if (!student) notFound();
  const performance = await getPerformance(userId);
  return (
    <>
      <Link href="/lms/admin/users?role=STUDENT" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-text">
        <ArrowLeft className="size-4" aria-hidden /> Students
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
