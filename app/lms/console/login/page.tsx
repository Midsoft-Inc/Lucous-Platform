import type { Metadata } from "next";
import { Logo } from "@/components/brand/logo";
import { ConsoleLoginForm } from "./console-login-form";

export const metadata: Metadata = { title: "Admin console", robots: { index: false, follow: false } };

/** Admin console sign-in (ADMIN_USERNAME / ADMIN_PASS from the environment). */
export default function ConsoleLoginPage() {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center bg-bg px-5 py-10">
      <div className="w-full max-w-[380px] animate-pop-in">
        <div className="mb-6 text-center">
          <Logo />
          <h1 className="mt-5 text-2xl font-bold tracking-[-0.02em]">Admin console</h1>
          <p className="mt-1.5 text-sm text-muted">Sign in to manage students, courses and payments.</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-pop">
          <ConsoleLoginForm />
        </div>
      </div>
    </main>
  );
}
