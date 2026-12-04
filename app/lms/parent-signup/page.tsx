import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { ParentSignupForm } from "./parent-signup-form";

export const metadata: Metadata = { title: "Parent sign up" };

export default function ParentSignupPage() {
  return (
    <AuthShell title="Join as a parent" description="Use the invite code from your child's Lucous account to follow their progress.">
      <Suspense>
        <ParentSignupForm />
      </Suspense>
    </AuthShell>
  );
}
