import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { ROLE_HOME } from "@/lib/auth/jwt";

export const dynamic = "force-dynamic";

/** /lms → the signed-in user's dashboard (middleware usually handles this first). */
export default async function LmsIndex() {
  const user = await getCurrentUser();
  if (!user) redirect("/lms/login");
  if (user.mustChangePassword) redirect("/lms/change-password");
  redirect(ROLE_HOME[user.role]);
}
