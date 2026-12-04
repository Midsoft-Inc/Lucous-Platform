import { nextSequence } from "@/models/Counter";

/** Current year in India Standard Time. */
function istYear(date = new Date()) {
  return Number(new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", year: "numeric" }).format(date));
}

/** Atomically generates a unique Learner ID, e.g. "LC-2026-000123". */
export async function generateLearnerId(date = new Date()) {
  const year = istYear(date);
  const seq = await nextSequence(`learner-${year}`);
  return `LC-${year}-${String(seq).padStart(6, "0")}`;
}
