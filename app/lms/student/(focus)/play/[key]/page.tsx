import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PlayRouter } from "@/components/play/router";
import { requirePageUser } from "@/lib/auth/session";
import { pickGrade, studentGrades } from "@/lib/play/access";
import { getPlayItem } from "@/lib/play/catalog";
import { itemSuitsGrade } from "@/lib/play/classes";

type Props = { params: Promise<{ key: string }>; searchParams: Promise<{ id?: string; class?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = getPlayItem((await params).key);
  return { title: item ? item.title : "Play Zone" };
}

export default async function PlayActivityPage({ params, searchParams }: Props) {
  const { key } = await params;
  const { id, class: requested } = await searchParams;
  const item = getPlayItem(key);
  if (!item) notFound();

  // Only students enrolled in a class course can play, and only at a class the item suits.
  const user = await requirePageUser(["STUDENT"]);
  const grades = await studentGrades(user.id);
  const grade = pickGrade(grades.filter((g) => itemSuitsGrade(item.key, g)), requested);
  if (!grade) redirect("/lms/student/play");

  return <PlayRouter itemKey={key} grade={grade} creationId={id && /^[a-f\d]{24}$/i.test(id) ? id : undefined} />;
}
