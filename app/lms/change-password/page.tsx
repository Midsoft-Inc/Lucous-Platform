import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { getCurrentUser } from "@/lib/auth/session";
import { ROLE_HOME } from "@/lib/auth/jwt";

export const metadata: Metadata = { title: "Change password" };
export const dynamic = "force-dynamic";

export default async function ChangePasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/lms/login");

  const forced = user.mustChangePassword;
  return (
    <AuthShell
      title={forced ? "Set your own password" : "Change password"}
      description={
        forced
          ? `Welcome to Lucous, ${user.name.split(" ")[0]}! Replace the temporary password from your welcome email to continue.`
          : "Choose a strong password you don't use anywhere else."
      }
    >
      <ChangePasswordForm forced={forced} cancelHref={forced ? null : ROLE_HOME[user.role]} />
    </AuthShell>
  );
}
