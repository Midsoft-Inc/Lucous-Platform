import type { Metadata } from "next";
import { BookOpen, FileCheck2, Users } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { Course, Enrollment, Submission } from "@/models";

export const metadata: Metadata = { title: "Teacher" };

export default async function TeacherHome() {
  const user = await requirePageUser(["TEACHER"]);
  const courses = await Course.find({ teacher: user.id }).select("_id").lean();
  const courseIds = courses.map((c) => c._id);
  const [students, pending] = await Promise.all([
    Enrollment.distinct("user", { course: { $in: courseIds }, status: "ACTIVE" }),
    Submission.countDocuments({ course: { $in: courseIds }, status: "SUBMITTED" }),
  ]);

  return (
    <>
      <PageHeader title={`Welcome, ${user.name.split(" ")[0]}`} description="Your classroom at a glance." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Your courses" value={courses.length} icon={<BookOpen />} />
        <StatCard label="Students" value={students.length} icon={<Users />} />
        <StatCard label="Submissions to grade" value={pending} icon={<FileCheck2 />} />
      </div>
    </>
  );
}
