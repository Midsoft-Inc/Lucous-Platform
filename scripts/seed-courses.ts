/**
 * Creates the 3D courses: Class 1 English, Class 2 Maths, Class 3 Maths,
 * Class 3 Work Education and Class 4 Maths.
 *   npm run seed:courses                         → creates whatever is missing
 *   npm run seed:courses -- --only class-2-maths → just one course
 *   npm run seed:courses -- --reset              → rebuilds (only courses nobody is enrolled in)
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { User } from "@/models";
import { COURSES_3D } from "./lib/courses";
import { seedCourse } from "./lib/seed-course";

async function main() {
  await connectDB();
  console.log(`Connected to MongoDB (${mongoose.connection.name})`);
  const teacher =
    (await User.findOne({ email: "ananya.rao@lucous.in", role: "TEACHER" }).select("_id").lean()) ??
    (await User.findOne({ role: "TEACHER", isActive: true }).sort({ createdAt: 1 }).select("_id").lean());
  if (!teacher) throw new Error("No teacher account found. Run `npm run seed` first or create a teacher in the admin panel.");
  const i = process.argv.indexOf("--only");
  const only = i > 0 ? process.argv[i + 1] : null;
  const list = only ? COURSES_3D.filter((c) => c.course.slug === only) : COURSES_3D;
  if (!list.length) throw new Error(`No course with slug "${only}". Options: ${COURSES_3D.map((c) => c.course.slug).join(", ")}`);
  for (const def of list) {
    console.log(`\n${def.course.title}`);
    await seedCourse(def, teacher._id, { reset: process.argv.includes("--reset") });
  }
}

main()
  .then(() => mongoose.disconnect())
  .catch(async (err) => {
    console.error("Course seed failed:", err);
    await mongoose.disconnect();
    process.exit(1);
  });
