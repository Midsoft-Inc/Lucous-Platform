import { connectDB } from "@/lib/db";
import { Course, Enrollment } from "@/models";
import { gradeOfCourse } from "./classes";

/** Per-instance cache: games save often, and enrolments rarely change within a minute. */
const gradeCache = new Map<string, { at: number; grades: number[] }>();
const GRADE_TTL_MS = 60_000;

/** Classes the student is actively enrolled in (from their courses), lowest first. */
export async function studentGrades(userId: string): Promise<number[]> {
  const hit = gradeCache.get(userId);
  if (hit && Date.now() - hit.at < GRADE_TTL_MS) return hit.grades;
  const grades = await loadGrades(userId);
  gradeCache.set(userId, { at: Date.now(), grades });
  if (gradeCache.size > 5000) gradeCache.clear();
  return grades;
}

async function loadGrades(userId: string): Promise<number[]> {
  await connectDB();
  const enrolments = await Enrollment.find({ user: userId, status: "ACTIVE" }).select("course").lean();
  if (!enrolments.length) return [];
  const courses = await Course.find({ _id: { $in: enrolments.map((e) => e.course) } })
    .select("grade title")
    .lean();
  const grades = new Set<number>();
  for (const c of courses) {
    const g = gradeOfCourse(c);
    if (g) grades.add(g);
  }
  return [...grades].sort((a, b) => a - b);
}

/** The class to show: the requested one if the student has it, else their first class. */
export function pickGrade(grades: number[], requested?: string | null): number | null {
  const n = Number(requested);
  if (grades.includes(n)) return n;
  return grades[0] ?? null;
}
