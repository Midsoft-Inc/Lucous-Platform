"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { api, ClientApiError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";

/** Creates a draft course and opens it in the builder at `${basePath}/<id>`. */
export function CreateCourseDialog({ basePath }: { basePath: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ id: string }>("/api/teacher/courses", { method: "POST", json: { title, category: category || "General" } });
      router.push(`${basePath}/${res.id}`);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Couldn't create the course");
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> New course
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Create a course</DialogTitle>
            <DialogDescription>It starts as a draft — add lessons, then publish when you&rsquo;re ready.</DialogDescription>
          </DialogHeader>
          <Field label="Course title" htmlFor="nc-title" required error={error ?? undefined}>
            <Input id="nc-title" value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
          </Field>
          <Field label="Category" htmlFor="nc-cat" hint="e.g. Mathematics, Coding, Science">
            <Input id="nc-cat" value={category} onChange={(e) => setCategory(e.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="submit" loading={loading} disabled={title.trim().length < 3}>
              Create and open builder
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
