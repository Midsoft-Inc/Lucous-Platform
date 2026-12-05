"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { toast } from "@/lib/client/toast";
import { api, ClientApiError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";

export type SettingsValues = {
  contactEmail: string;
  contactPhone: string;
  address: string;
  termsText: string;
  privacyText: string;
  refundText: string;
  weakTopicThreshold: number;
  socials: { instagram: string; youtube: string; linkedin: string };
};

export function SettingsForm({ initial }: { initial: SettingsValues }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof SettingsValues>(k: K, v: SettingsValues[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api("/api/admin/settings", { method: "PUT", json: form });
      toast.success("Settings saved");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't save settings");
    } finally {
      setSaving(false);
    }
  }

  const section = "rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6";
  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      <section className={section} aria-labelledby="s-contact">
        <h2 id="s-contact" className="t-section mb-4">Contact information</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Contact email" htmlFor="s-email">
            <Input id="s-email" type="email" value={form.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} />
          </Field>
          <Field label="Contact phone" htmlFor="s-phone">
            <Input id="s-phone" value={form.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} />
          </Field>
          <Field label="Address" htmlFor="s-address" className="sm:col-span-2">
            <Input id="s-address" value={form.address} onChange={(e) => set("address", e.target.value)} />
          </Field>
          {(["instagram", "youtube", "linkedin"] as const).map((k) => (
            <Field key={k} label={`${k[0]!.toUpperCase()}${k.slice(1)} URL`} htmlFor={`s-${k}`}>
              <Input id={`s-${k}`} type="url" value={form.socials[k]} onChange={(e) => set("socials", { ...form.socials, [k]: e.target.value })} placeholder="https://…" />
            </Field>
          ))}
        </div>
      </section>

      <section className={section} aria-labelledby="s-learning">
        <h2 id="s-learning" className="t-section mb-4">Learning</h2>
        <Field label="Weak-topic threshold (%)" htmlFor="s-threshold" hint="Topics with an average score below this appear in learners' Weak Topics panel.">
          <Input id="s-threshold" type="number" min={1} max={100} value={form.weakTopicThreshold} onChange={(e) => set("weakTopicThreshold", Number(e.target.value))} className="max-w-[160px]" />
        </Field>
      </section>

      <section className={section} aria-labelledby="s-legal">
        <h2 id="s-legal" className="t-section mb-2">Legal pages</h2>
        <p className="mb-5 text-sm text-muted">Plain text. Separate paragraphs with a blank line; start a line with “## ” for a heading. Leave empty to use the default text.</p>
        <div className="flex flex-col gap-5">
          <Field label="Terms & Conditions" htmlFor="s-terms">
            <Textarea id="s-terms" value={form.termsText} onChange={(e) => set("termsText", e.target.value)} className="min-h-[220px] font-mono text-sm" />
          </Field>
          <Field label="Privacy Policy" htmlFor="s-privacy">
            <Textarea id="s-privacy" value={form.privacyText} onChange={(e) => set("privacyText", e.target.value)} className="min-h-[180px] font-mono text-sm" />
          </Field>
          <Field label="Refund Policy" htmlFor="s-refund">
            <Textarea id="s-refund" value={form.refundText} onChange={(e) => set("refundText", e.target.value)} className="min-h-[160px] font-mono text-sm" />
          </Field>
        </div>
      </section>

      <div className="sticky bottom-4 flex justify-end">
        <Button type="submit" loading={saving} className="shadow-lift">
          <Save /> Save settings
        </Button>
      </div>
    </form>
  );
}
