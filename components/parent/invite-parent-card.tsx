"use client";

import { useState } from "react";
import { Check, Copy, HeartHandshake } from "lucide-react";
import { toast } from "@/lib/client/toast";
import { api, ClientApiError } from "@/lib/client/api";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/** Lets a student create a one-time code that links a parent account. */
export function InviteParentCard() {
  const [invite, setInvite] = useState<{ code: string; expiresAt: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function create() {
    setLoading(true);
    try {
      setInvite(await api<{ code: string; expiresAt: string }>("/api/student/parent-invite", { method: "POST" }));
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't create an invite");
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    if (!invite) return;
    const link = `${window.location.origin}/lms/parent-signup?code=${invite.code}`;
    await navigator.clipboard.writeText(`Join me on Lucous! Use invite code ${invite.code} at ${link}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <section aria-labelledby="invite-parent" className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <HeartHandshake className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="invite-parent" className="t-section">Invite a parent</h2>
          <p className="mt-1 text-sm text-muted">
            Create a one-time code so a parent or guardian can follow your progress (read-only). Codes last 7 days.
          </p>
          {invite ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="rounded-xl border border-border bg-surface-2 px-4 py-2 font-mono text-xl tracking-[0.2em]">{invite.code}</span>
              <Button variant="secondary" size="sm" onClick={() => void copy()}>
                {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy invite"}
              </Button>
              <span className="text-xs text-muted">Expires {formatDate(invite.expiresAt)}</span>
            </div>
          ) : (
            <Button className="mt-4" size="sm" onClick={() => void create()} loading={loading}>
              Create invite code
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
