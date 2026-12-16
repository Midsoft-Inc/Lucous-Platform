import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ActivityRunner } from "@/components/play/activity-runner";
import { getActivity } from "@/lib/activities";
import { requirePageUser } from "@/lib/auth/session";
import { studentGrades } from "@/lib/play/access";
import { gradeOfActivity } from "@/lib/play/classes";

type Props = { params: Promise<{ activityKey: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const meta = getActivity((await params).activityKey);
  return { title: meta ? meta.title : "Play Zone" };
}

/** A built-in course game or simulation, playable only by students enrolled in its class. */
export default async function PlayCourseActivityPage({ params }: Props) {
  const { activityKey } = await params;
  const meta = getActivity(activityKey);
  if (!meta) notFound();
  const user = await requirePageUser(["STUDENT"]);
  const grades = await studentGrades(user.id);
  if (!grades.includes(gradeOfActivity(meta.key))) redirect("/lms/student/play");
  return <ActivityRunner activityKey={meta.key} />;
}
