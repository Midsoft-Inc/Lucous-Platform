"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, ImagePlus, Save, Trash2 } from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { BuilderData } from "@/lib/queries/teacher";
import { api, ClientApiError } from "@/lib/client/api";
import { CourseThumbnail } from "@/components/courses/course-thumbnail";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field, Label } from "@/components/ui/label";
import { TagInput } from "@/components/ui/tag-input";

type Props = { data: BuilderData; isAdmin: boolean; afterDeleteHref: string };

export function DetailsForm({ data, isAdmin, afterDeleteHref }: Props) {
  const router = useRouter();
  const c = data.course;
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    title: c.title,
    slug: c.slug,
    shortDescription: c.shortDescription,
    description: c.description,
    price: String(c.price),
    discountPrice: c.discountPrice != null ? String(c.discountPrice) : "",
    category: c.category,
    level: c.level,
    grade: c.grade != null ? String(c.grade) : "",
    language: c.language,
    whatYoullLearn: c.whatYoullLearn,
    requirements: c.requirements,
    featured: c.featured,
    teacherId: c.teacherId,
  });
  const [thumb, setThumb] = useState(c.thumbnailUrl);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function save(e?: React.FormEvent) {
    e?.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        title: form.title,
        slug: form.slug,
        shortDescription: form.shortDescription,
        description: form.description,
        price: Number(form.price || 0),
        discountPrice: form.discountPrice === "" ? null : Number(form.discountPrice),
        category: form.category,
        level: form.level,
        grade: form.grade === "" ? null : Number(form.grade),
        language: form.language,
        whatYoullLearn: form.whatYoullLearn,
        requirements: form.requirements,
      };
      if (isAdmin) Object.assign(payload, { featured: form.featured, teacherId: form.teacherId });
      const res = await api<{ slug: string }>(`/api/teacher/courses/${c.id}`, { method: "PATCH", json: payload });
      set("slug", res.slug);
      toast.success("Course saved");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't save the course");
    } finally {
      setSaving(false);
    }
  }

  async function uploadThumb(file?: File) {
    if (!file) return;
    setUploading(true);
    const body = new FormData();
    body.set("file", file);
    try {
      const res = await api<{ thumbnailUrl: string }>(`/api/teacher/courses/${c.id}/thumbnail`, { method: "POST", body });
      setThumb(res.thumbnailUrl);
      toast.success("Thumbnail updated");
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function remove() {
    setDeleting(true);
    try {
      await api(`/api/teacher/courses/${c.id}`, { method: "DELETE" });
      toast.success("Course deleted");
      router.replace(afterDeleteHref);
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't delete");
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={save} className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="flex flex-col gap-5">
        <Field label="Title" htmlFor="c-title" required>
          <Input id="c-title" value={form.title} onChange={(e) => set("title", e.target.value)} />
        </Field>
        <Field label="URL slug" htmlFor="c-slug" hint={`/courses/${form.slug}`}>
          <Input id="c-slug" value={form.slug} onChange={(e) => set("slug", e.target.value.toLowerCase())} />
        </Field>
        <Field label="Short description" htmlFor="c-short" hint="Shown on course cards (max 300 characters).">
          <Textarea id="c-short" value={form.shortDescription} maxLength={300} onChange={(e) => set("shortDescription", e.target.value)} className="min-h-[80px]" />
        </Field>
        <Field label="Full description" htmlFor="c-desc" hint="Separate paragraphs with a blank line.">
          <Textarea id="c-desc" value={form.description} onChange={(e) => set("description", e.target.value)} className="min-h-[180px]" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-4">
          <Field label="Class" htmlFor="c-grade" hint="Unlocks that class's Play Zone">
            <Select id="c-grade" value={form.grade} onChange={(e) => set("grade", e.target.value)}>
              <option value="">Not class-based</option>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i + 1} value={String(i + 1)}>
                  Class {i + 1}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Category" htmlFor="c-cat">
            <Input id="c-cat" value={form.category} onChange={(e) => set("category", e.target.value)} />
          </Field>
          <Field label="Level" htmlFor="c-level">
            <Select id="c-level" value={form.level} onChange={(e) => set("level", e.target.value as typeof form.level)}>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </Select>
          </Field>
          <Field label="Language" htmlFor="c-lang">
            <Input id="c-lang" value={form.language} onChange={(e) => set("language", e.target.value)} />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Price (₹)" htmlFor="c-price" hint="Whole rupees. 0 = not purchasable online.">
            <Input id="c-price" type="number" min={0} step={1} inputMode="numeric" value={form.price} onChange={(e) => set("price", e.target.value)} />
          </Field>
          <Field label="Discount price (₹)" htmlFor="c-disc" hint="Optional; must be lower than the price.">
            <Input id="c-disc" type="number" min={0} step={1} inputMode="numeric" value={form.discountPrice} onChange={(e) => set("discountPrice", e.target.value)} />
          </Field>
        </div>
        <Field label="What you'll learn" htmlFor="c-learn" hint="Press Enter after each outcome.">
          <TagInput id="c-learn" value={form.whatYoullLearn} onChange={(v) => set("whatYoullLearn", v)} max={20} placeholder="e.g. Mental maths shortcuts" />
        </Field>
        <Field label="Requirements" htmlFor="c-req">
          <TagInput id="c-req" value={form.requirements} onChange={(v) => set("requirements", v)} max={20} placeholder="e.g. A laptop" />
        </Field>
        {isAdmin && (
          <div className="grid gap-5 rounded-2xl border border-dashed border-border p-4 sm:grid-cols-2">
            <Field label="Teacher" htmlFor="c-teacher">
              <Select id="c-teacher" value={form.teacherId} onChange={(e) => set("teacherId", e.target.value)}>
                {data.teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="flex items-center gap-3 sm:pt-7">
              <Checkbox id="c-featured" checked={form.featured} onCheckedChange={(v) => set("featured", v === true)} />
              <Label htmlFor="c-featured" className="font-normal">
                Feature on the home page
              </Label>
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={saving}>
            <Save /> Save details
          </Button>
          <Button asChild variant="secondary">
            <a href={`/courses/${form.slug}`} target="_blank" rel="noopener">
              <Eye /> View public page
            </a>
          </Button>
        </div>
      </div>

      <aside className="flex flex-col gap-5">
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-soft">
          <Label>Thumbnail</Label>
          <CourseThumbnail title={form.title} category={form.category} src={thumb} className="mt-3" />
          <Button type="button" variant="secondary" size="sm" className="mt-3 w-full" loading={uploading} onClick={() => fileRef.current?.click()}>
            <ImagePlus /> Upload image
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-label="Upload thumbnail"
            onChange={(e) => {
              void uploadThumb(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <p className="mt-2 text-xs text-muted">PNG, JPG or WebP · max 4 MB · 16:10 works best</p>
        </div>
        <div className="rounded-2xl border border-danger/30 bg-danger-soft/30 p-4">
          <p className="text-sm font-medium text-danger">Danger zone</p>
          <p className="mt-1 text-xs text-muted">Courses with learners or payments can&rsquo;t be deleted — unpublish them instead.</p>
          <Dialog>
            <DialogTrigger asChild>
              <Button type="button" variant="danger" size="sm" className="mt-3" disabled={c.students > 0}>
                <Trash2 /> Delete course
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete “{c.title}”?</DialogTitle>
                <DialogDescription>This removes all levels, lessons, games, assignments and events. This can&rsquo;t be undone.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="danger" loading={deleting} onClick={() => void remove()}>
                  Delete permanently
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </aside>
    </form>
  );
}
