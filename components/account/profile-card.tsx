"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, Copy, Trash2 } from "lucide-react";
import { toast } from "@/lib/client/toast";
import { api, ClientApiError } from "@/lib/client/api";
import { indianPhoneSchema, personNameSchema } from "@/lib/validators";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";

type Props = {
  name: string;
  email: string | null;
  phone: string;
  learnerId: string | null;
  avatarUrl: string;
};

export function ProfileCard(props: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatarUrl, setAvatarUrl] = useState(props.avatarUrl);
  const [name, setName] = useState(props.name);
  const [phone, setPhone] = useState(props.phone.replace(/^\+91/, ""));
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function uploadAvatar(file: File | undefined) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast.error("Photo must be under 2 MB");
    setUploading(true);
    const body = new FormData();
    body.set("file", file);
    try {
      const data = await api<{ avatarUrl: string }>("/api/account/avatar", { method: "POST", body });
      setAvatarUrl(data.avatarUrl);
      toast.success("Photo updated");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function removeAvatar() {
    try {
      await api("/api/account/avatar", { method: "DELETE" });
      setAvatarUrl("");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't remove the photo");
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const n = personNameSchema.safeParse(name);
    const p = indianPhoneSchema.safeParse(phone);
    const next = { name: n.success ? undefined : n.error.issues[0]?.message, phone: p.success ? undefined : p.error.issues[0]?.message };
    setErrors(next);
    if (!n.success || !p.success) return;
    setSaving(true);
    try {
      await api("/api/account", { method: "PATCH", json: { name: n.data, phone: p.data } });
      toast.success("Profile saved");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't save your profile");
    } finally {
      setSaving(false);
    }
  }

  async function copyId() {
    if (!props.learnerId) return;
    await navigator.clipboard.writeText(props.learnerId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const dirty = name !== props.name || `+91${phone.replace(/\D/g, "").slice(-10)}` !== props.phone;

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        <div className="relative">
          <Avatar name={name} src={avatarUrl} size="xl" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full border border-border bg-surface shadow-soft hover:bg-surface-2"
            aria-label="Change profile photo"
          >
            <Camera className="size-4" />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-label="Upload profile photo"
            onChange={(e) => {
              void uploadAvatar(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xl font-semibold leading-tight">{props.name}</p>
          <p className="text-sm text-muted">{props.email}</p>
          {props.learnerId && (
            <button
              type="button"
              onClick={() => void copyId()}
              className="mt-2 inline-flex items-center gap-2 rounded-full border border-border bg-surface-2 px-3 py-1 font-mono text-xs hover:bg-text/5"
              aria-label="Copy Learner ID"
            >
              {props.learnerId} {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5 text-muted" />}
            </button>
          )}
        </div>
        {avatarUrl && (
          <Button variant="ghost" size="sm" onClick={() => void removeAvatar()}>
            <Trash2 /> Remove photo
          </Button>
        )}
      </div>

      <form onSubmit={save} noValidate className="mt-8 grid gap-5 sm:grid-cols-2">
        <Field label="Full name" htmlFor="acc-name" error={errors.name}>
          <Input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </Field>
        <Field label="Mobile number" htmlFor="acc-phone" error={errors.phone}>
          <div className="flex">
            <span className="flex h-12 items-center rounded-l-xl border border-r-0 border-border bg-surface-2 px-3 text-sm text-muted">+91</span>
            <Input id="acc-phone" type="tel" inputMode="numeric" className="rounded-l-none" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
        </Field>
        <Field label="Email" htmlFor="acc-email" hint="Contact support to change your login email.">
          <Input id="acc-email" value={props.email ?? ""} disabled />
        </Field>
        <div className="flex items-end">
          <Button type="submit" loading={saving} disabled={!dirty}>
            Save changes
          </Button>
        </div>
      </form>
    </div>
  );
}
