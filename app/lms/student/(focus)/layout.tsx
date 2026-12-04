import { requirePageUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/** Distraction-free layout (course player, printable invoices): no dashboard sidebar. */
export default async function StudentFocusLayout({ children }: { children: React.ReactNode }) {
  await requirePageUser(["STUDENT"]);
  return <>{children}</>;
}
