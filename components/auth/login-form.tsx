"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, GraduationCap, HeartHandshake } from "lucide-react";
import { toast } from "@/lib/client/toast";
import { api, ClientApiError } from "@/lib/client/api";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input, PasswordInput } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Mode = "standard" | "parent";
type LoginResult = { redirectTo: string };

/** Only allow same-origin relative redirects. */
function safeNext(next: string | null) {
  return next && next.startsWith("/lms/") && !next.startsWith("//") ? next : null;
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<Mode>("standard");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const payload =
      mode === "standard"
        ? { mode, email: String(form.get("email") ?? ""), password: String(form.get("password") ?? "") }
        : {
            mode,
            username: String(form.get("username") ?? ""),
            password: String(form.get("password") ?? ""),
            learnerId: String(form.get("learnerId") ?? ""),
          };

    setLoading(true);
    try {
      const data = await api<LoginResult>("/api/auth/login", { method: "POST", json: payload });
      const next = safeNext(params.get("next"));
      const target = data.redirectTo === "/lms/change-password" ? data.redirectTo : next ?? data.redirectTo;
      toast.success("Signed in");
      router.replace(target);
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Unable to sign in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Logo className="mb-5" />
          <h1 className="text-2xl font-semibold">Welcome back</h1>
          <p className="mt-1 text-sm text-muted">Sign in to continue learning with Lucous.</p>
        </div>

        <Tabs value={mode} onValueChange={(v) => { setMode(v as Mode); setError(null); }}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="standard">
              <GraduationCap /> Learner / Staff
            </TabsTrigger>
            <TabsTrigger value="parent">
              <HeartHandshake /> Parent
            </TabsTrigger>
          </TabsList>

          <form onSubmit={onSubmit} noValidate className="mt-5 flex flex-col gap-4" aria-describedby={error ? "login-error" : undefined}>
            {mode === "standard" ? (
              <Field label="Email" htmlFor="email">
                <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required autoFocus />
              </Field>
            ) : (
              <>
                <Field label="Username" htmlFor="username">
                  <Input id="username" name="username" autoComplete="username" placeholder="sharma.parent" required autoFocus />
                </Field>
                <Field label="Child's Learner ID" htmlFor="learnerId" hint="Found on your child's Lucous account, e.g. LC-2026-000123.">
                  <Input
                    id="learnerId"
                    name="learnerId"
                    placeholder="LC-2026-000123"
                    autoCapitalize="characters"
                    className="uppercase placeholder:normal-case"
                    required
                  />
                </Field>
              </>
            )}

            <Field
              label="Password"
              htmlFor="password"
              hint={
                <Link href="/lms/forgot-password" className="font-medium text-primary underline-offset-4 hover:underline">
                  Forgot password?
                </Link>
              }
            >
              <PasswordInput id="password" name="password" autoComplete="current-password" required />
            </Field>

            {error && (
              <p id="login-error" role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
                {error}
              </p>
            )}

            <Button type="submit" size="lg" block className="mt-1" loading={loading}>
              Sign in <ArrowRight />
            </Button>

            <p className="text-center text-sm text-muted">
              New to Lucous?{" "}
              <Link href="/courses" className="font-medium text-primary underline-offset-4 hover:underline">
                Explore courses
              </Link>
            </p>
          </form>
        </Tabs>
      </div>
    </div>
  );
}