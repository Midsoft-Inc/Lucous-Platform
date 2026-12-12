import { ClipboardList, FileQuestion, FlaskConical, Gamepad2, PlayCircle, Timer, type LucideIcon } from "lucide-react";

/** Client-safe lesson type list (mirrors models/Lesson.ts without importing Mongoose). */
export const LESSON_TYPE_LIST = ["video", "game", "simulation", "quiz", "exam", "assignment"] as const;
export type LessonKind = (typeof LESSON_TYPE_LIST)[number];

export const LESSON_META: Record<LessonKind, { label: string; icon: LucideIcon; hint: string }> = {
  video: { label: "Video", icon: PlayCircle, hint: "A YouTube video" },
  game: { label: "Game", icon: Gamepad2, hint: "A scored HTML game" },
  simulation: { label: "Simulation", icon: FlaskConical, hint: "An interactive HTML simulation" },
  quiz: { label: "Quiz", icon: FileQuestion, hint: "Practice questions with feedback" },
  exam: { label: "Test / Exam", icon: Timer, hint: "A timed, graded test" },
  assignment: { label: "Assignment", icon: ClipboardList, hint: "A task with a PDF and due date" },
};

export const isHtmlLesson = (t: string) => t === "game" || t === "simulation";
export const isQuizLesson = (t: string) => t === "quiz" || t === "exam";

/** Lesson title without the seeded type prefix ("Game: Shape Sorter" → "Shape Sorter"); the type is shown separately. */
export const lessonTitle = (title: string) => title.replace(/^(Video|Simulation|Game|Quiz|Test):\s*/i, "");

/** "Chapter 3 · Learning Numbers 0–10" → { label: "Chapter 3", name: "Learning Numbers 0–10" }. */
export function moduleParts(title: string) {
  const i = title.indexOf(" · ");
  return i > 0 ? { label: title.slice(0, i), name: title.slice(i + 3) } : { label: "", name: title };
}

/** Short, student-facing names for each lesson type. */
export const STUDENT_LESSON_LABEL: Record<LessonKind, string> = {
  video: "Video",
  game: "Game",
  simulation: "3D Lab",
  quiz: "Quiz",
  exam: "Final test",
  assignment: "Assignment",
};
