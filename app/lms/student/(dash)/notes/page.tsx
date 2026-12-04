import type { Metadata } from "next";
import type { Types } from "mongoose";
import { PageHeader } from "@/components/dashboard/page-header";
import { requirePageUser } from "@/lib/auth/session";
import { connectDB } from "@/lib/db";
import { noteToView } from "@/lib/notes";
import { Note } from "@/models";
import { NotesBoard, type NoteGroup } from "./notes-board";

export const metadata: Metadata = { title: "My notes" };

export default async function StudentNotesPage() {
  const user = await requirePageUser(["STUDENT"]);
  await connectDB();
  const notes = await Note.find({ user: user.id })
    .sort({ updatedAt: -1 })
    .limit(1000)
    .populate<{ course: { _id: Types.ObjectId; title: string } | null; lesson: { _id: Types.ObjectId; title: string } | null }>([
      { path: "course", select: "title" },
      { path: "lesson", select: "title" },
    ])
    .lean();

  const groups = new Map<string, NoteGroup>();
  for (const n of notes) {
    if (!n.course || !n.lesson) continue;
    const key = String(n.course._id);
    const g = groups.get(key) ?? { courseId: key, courseTitle: n.course.title, notes: [] };
    g.notes.push({ ...noteToView({ ...n, lesson: n.lesson._id }), lessonTitle: n.lesson.title });
    groups.set(key, g);
  }

  return (
    <>
      <PageHeader title="My notes" description="Every sticky note you've taken, across all your courses." />
      <NotesBoard groups={[...groups.values()]} />
    </>
  );
}
