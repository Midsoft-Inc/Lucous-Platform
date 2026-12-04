import { DashboardShell } from "@/components/dashboard/shell";
import { requirePageUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser(["STUDENT"]);
  return <DashboardShell user={user}>{children}</DashboardShell>;
}
