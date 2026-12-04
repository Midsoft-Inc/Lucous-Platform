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
