/**
 * Creates the "Class 1 – Maths" course.
 *   npm run seed:class1           → creates it if missing
 *   npm run seed:class1 -- --reset → rebuilds it (only when nobody is enrolled)
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { User } from "@/models";
import { seedClass1Maths } from "./lib/class1-maths";

async function main() {
  await connectDB();
  console.log(`Connected to MongoDB (${mongoose.connection.name})`);
  const teacher =
    (await User.findOne({ email: "ananya.rao@lucous.in", role: "TEACHER" }).select("_id").lean()) ??
    (await User.findOne({ role: "TEACHER", isActive: true }).sort({ createdAt: 1 }).select("_id").lean());
  if (!teacher) throw new Error("No teacher account found. Run `npm run seed` first or create a teacher in the admin panel.");
  await seedClass1Maths(teacher._id, { reset: process.argv.includes("--reset") });
}

main()
  .then(() => mongoose.disconnect())
  .catch(async (err) => {
    console.error("Class 1 – Maths seed failed:", err);
    await mongoose.disconnect();
    process.exit(1);
  });
