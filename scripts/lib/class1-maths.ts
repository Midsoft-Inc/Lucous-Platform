import type { Types } from "mongoose";
import { CLASS1_CHAPTERS, CLASS1_COURSE, CLASS1_FINAL_TEST } from "./class1-maths-content";
import { seedCourse } from "./seed-course";

/** Creates (or completes) the "Class 1 – Maths" course. */
export function seedClass1Maths(teacherId: Types.ObjectId, opts: { reset?: boolean } = {}) {
  return seedCourse(
    { course: CLASS1_COURSE, chapters: CLASS1_CHAPTERS, finalTest: { title: "Class 1 Maths Test", items: CLASS1_FINAL_TEST, minutes: 30 } },
    teacherId,
    opts,
  );
}
