"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { toast } from "@/lib/client/toast";
import { api, ClientApiError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";

export function LinkChildDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await api<{ child: { name: string } }>("/api/parent/children", { method: "POST", json: { code } });
      toast.success(`${data.child.name} is now linked to your account`);
      setOpen(false);
      setCode("");
      router.refresh();
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Couldn't link the child.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">
          <UserPlus /> Link a child
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Link a child</DialogTitle>
            <DialogDescription>
              Ask your child to open <strong>My Account → Invite a parent</strong> in Lucous and share the code with you.
            </DialogDescription>
          </DialogHeader>
          <Field label="Invite code" htmlFor="invite-code" error={error ?? undefined}>
            <Input
              id="invite-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="K7QM-4XPA"
              className="font-mono uppercase tracking-widest"
              autoComplete="off"
              autoFocus
            />
          </Field>
          <DialogFooter>
            <Button type="submit" loading={loading} disabled={code.replace(/[^A-Z0-9]/g, "").length !== 8}>
              Link child
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
