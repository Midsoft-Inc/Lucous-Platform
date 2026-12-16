/**
 * Class-wise Play Zone: which school class each activity belongs to.
 * Client-safe (no database access).
 */
import type { GradeBand } from "./catalog";

export const MIN_GRADE = 1;
export const MAX_GRADE = 10;

/** A course's class: the explicit `grade`, else "Class N" in its title. */
export function gradeOfCourse(course: { grade?: number | null; title?: string | null }): number | null {
  if (course.grade && course.grade >= 1 && course.grade <= 12) return course.grade;
  const m = /\bclass\s*(\d{1,2})\b/i.exec(course.title ?? "");
  const n = m ? Number(m[1]) : NaN;
  return n >= 1 && n <= 12 ? n : null;
}

/** Question difficulty used by the adventures for a class. */
export function bandForGrade(grade: number): GradeBand {
  if (grade <= 2) return "g1";
  if (grade <= 4) return "g3";
  if (grade <= 6) return "g5";
  if (grade <= 8) return "g7";
  return "g9";
}

/** Built-in course activities are keyed by course, e.g. "m3-…" is Class 3 Maths. */
const PREFIX = /^([a-z])(\d{1,2})-/;
export const SUBJECT_BY_PREFIX: Record<string, { label: string; from: string; to: string }> = {
  m: { label: "Maths", from: "#F97316", to: "#DB2777" },
  s: { label: "Science", from: "#16A34A", to: "#0EA5E9" },
  e: { label: "English", from: "#2563EB", to: "#7C3AED" },
  w: { label: "Work education", from: "#CA8A04", to: "#EA580C" },
  p: { label: "Life skills", from: "#DB2777", to: "#8B5CF6" },
  v: { label: "Vocational", from: "#0F766E", to: "#2563EB" },
};

/** The class a built-in activity is for. Un-prefixed keys are the original Class 1 Maths set. */
export function gradeOfActivity(key: string): number {
  const m = PREFIX.exec(key);
  return m ? Number(m[2]) : 1;
}

export function subjectOfActivity(key: string) {
  const m = PREFIX.exec(key);
  return SUBJECT_BY_PREFIX[m ? m[1] : "m"] ?? SUBJECT_BY_PREFIX.m;
}

/** Classes each Play Zone item suits (inclusive). Items not listed suit every class. */
export const ITEM_GRADES: Record<string, [number, number]> = {
  "lab-pendulum": [7, 10],
  "lab-projectile": [9, 10],
  "lab-circuit": [6, 10],
  "lab-density": [5, 9],
  "lab-ph": [7, 10],
  "lab-plant": [4, 8],
  "lab-heat": [5, 9],
  "code-lab": [3, 10],
  "atom-builder": [8, 10],
};

export function itemSuitsGrade(itemKey: string, grade: number) {
  const r = ITEM_GRADES[itemKey];
  return !r || (grade >= r[0] && grade <= r[1]);
}

/** Play Zone reward/state keys for built-in course activities. */
export const ACT_PREFIX = "act:";
