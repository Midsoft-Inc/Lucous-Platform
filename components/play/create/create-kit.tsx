"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, FolderOpen, Loader2, Plus, Save, Trash2, X } from "lucide-react";
import { api } from "@/lib/client/api";
import { toast } from "@/lib/client/toast";
import type { CreationView } from "@/lib/play/creations";
import type { CreationKind } from "@/models/Creation";
import { cn, formatDate } from "@/lib/utils";

/**
 * One editable creation (drawing, comic, deck…): loads it by id, tracks unsaved
 * changes and saves with POST (first time) or PATCH.
 */
export function useCreation<T extends Record<string, unknown>>(kind: CreationKind, initialId: string | undefined, blank: () => T, defaultTitle: string) {
  const [id, setId] = useState<string | undefined>(initialId);
  const [title, setTitleState] = useState(defaultTitle);
  const [data, setDataState] = useState<T>(blank);
  const [loading, setLoading] = useState(Boolean(initialId));
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [version, setVersion] = useState(0); // bumps when a different document is loaded

  const open = useCallback(
    async (openId: string) => {
      setLoading(true);
      try {
        const r = await api<{ creation: CreationView }>(`/api/student/play/creations/${openId}`);
        if (r.creation.kind !== kind) throw new Error("wrong kind");
        setId(r.creation.id);
        setTitleState(r.creation.title);
        setDataState({ ...blank(), ...(r.creation.data as T) });
        setDirty(false);
        setVersion((v) => v + 1);
        window.history.replaceState(null, "", `?id=${r.creation.id}`);
      } catch {
        toast.error("Couldn't open that project");
      } finally {
        setLoading(false);
      }
    },
    [kind, blank],
  );

  useEffect(() => {
    if (initialId) void open(initialId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = useCallback(() => {
    setId(undefined);
    setTitleState(defaultTitle);
    setDataState(blank());
    setDirty(false);
    setVersion((v) => v + 1);
    window.history.replaceState(null, "", window.location.pathname);
  }, [blank, defaultTitle]);

  const setData = useCallback((next: T | ((prev: T) => T)) => {
    setDataState(next);
    setDirty(true);
  }, []);
  const setTitle = useCallback((t: string) => {
    setTitleState(t);
    setDirty(true);
  }, []);

  const save = useCallback(
    async (thumbnail?: string, override?: T) => {
      const body = { title: title.trim() || defaultTitle, data: override ?? data, ...(thumbnail !== undefined ? { thumbnail } : {}) };
      setSaving(true);
      try {
        if (id) {
          await api(`/api/student/play/creations/${id}`, { method: "PATCH", json: body });
        } else {
          const r = await api<{ creation: CreationView }>("/api/student/play/creations", { method: "POST", json: { kind, ...body } });
          setId(r.creation.id);
          window.history.replaceState(null, "", `?id=${r.creation.id}`);
        }
        setDirty(false);
        toast.success("Saved");
        return true;
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Couldn't save");
        return false;
      } finally {
        setSaving(false);
      }
    },
    [id, kind, title, data, defaultTitle],
  );

  // Warn before leaving with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  return { id, title, setTitle, data, setData, loading, saving, dirty, save, open, reset, version };
}

/** Title field, Save button and "My projects" drawer, placed in the PlayFrame header. */
export function CreateActions({
  kind,
  title,
  onTitle,
  onSave,
  saving,
  dirty,
  onOpen,
  onNew,
  currentId,
  extra,
}: {
  kind: CreationKind;
  title: string;
  onTitle: (t: string) => void;
  onSave: () => void;
  saving: boolean;
  dirty: boolean;
  onOpen: (id: string) => void;
  onNew: () => void;
  currentId?: string;
  extra?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  // A project that has never been saved always offers "Save".
  const unsaved = dirty || !currentId;
  return (
    <>
      <input
        value={title}
        onChange={(e) => onTitle(e.target.value.slice(0, 120))}
        className="hidden h-9 w-44 rounded-xl border border-border bg-surface-2 px-3 text-sm font-medium outline-none transition focus:border-primary/50 focus:bg-surface md:block lg:w-60"
        aria-label="Project title"
        placeholder="Untitled"
      />
      {extra}
      <button type="button" onClick={() => setOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-semibold transition hover:bg-surface-2">
        <FolderOpen className="size-4" /> <span className="hidden sm:inline">My projects</span>
      </button>
      <button type="button" onClick={onSave} disabled={saving} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-primary-fg shadow-soft transition hover:bg-primary/90 disabled:opacity-60">
        {saving ? <Loader2 className="size-4 animate-spin" /> : unsaved ? <Save className="size-4" /> : <Check className="size-4" />}
        <span className="hidden sm:inline">{unsaved ? "Save" : "Saved"}</span>
      </button>
      <ProjectsDrawer
        kind={kind}
        open={open}
        onClose={() => setOpen(false)}
        currentId={currentId}
        onOpen={(id) => {
          setOpen(false);
          onOpen(id);
        }}
        onNew={() => {
          setOpen(false);
          onNew();
        }}
        onTitleMobile={{ title, onTitle }}
      />
    </>
  );
}

function ProjectsDrawer({
  kind,
  open,
  onClose,
  onOpen,
  onNew,
  currentId,
  onTitleMobile,
}: {
  kind: CreationKind;
  open: boolean;
  onClose: () => void;
  onOpen: (id: string) => void;
  onNew: () => void;
  currentId?: string;
  onTitleMobile: { title: string; onTitle: (t: string) => void };
}) {
  const [items, setItems] = useState<CreationView[] | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setItems(null);
    api<{ creations: CreationView[] }>(`/api/student/play/creations?kind=${kind}`)
      .then((r) => setItems(r.creations))
      .catch(() => setItems([]));
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, kind, onClose]);

  const remove = async (id: string) => {
    if (!window.confirm("Delete this project? This can't be undone.")) return;
    try {
      await api(`/api/student/play/creations/${id}`, { method: "DELETE" });
      setItems((list) => list?.filter((i) => i.id !== id) ?? null);
      toast.success("Deleted");
      if (id === currentId) onNew();
    } catch {
      toast.error("Couldn't delete");
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="My projects">
          <motion.div className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-surface text-text shadow-pop"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <h2 className="font-semibold">My projects</h2>
              <button ref={closeRef} type="button" onClick={onClose} className="inline-flex size-8 items-center justify-center rounded-lg hover:bg-surface-2" aria-label="Close">
                <X className="size-4" />
              </button>
            </div>
            <div className="border-b border-border p-4 md:hidden">
              <label className="text-xs font-semibold text-muted" htmlFor="mobile-title">
                Title
              </label>
              <input id="mobile-title" value={onTitleMobile.title} onChange={(e) => onTitleMobile.onTitle(e.target.value.slice(0, 120))} className="mt-1 h-10 w-full rounded-xl border border-border bg-surface-2 px-3 text-sm outline-none focus:border-primary/50" />
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <button type="button" onClick={onNew} className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border py-3 text-sm font-semibold text-muted transition hover:border-primary/40 hover:text-primary">
                <Plus className="size-4" /> New project
              </button>
              {items === null ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="size-5 animate-spin text-muted" />
                </div>
              ) : items.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted">Nothing saved yet.</p>
              ) : (
                <ul className="space-y-2">
                  {items.map((c) => (
                    <li key={c.id} className={cn("group flex items-center gap-3 rounded-xl border p-2 transition", c.id === currentId ? "border-primary/40 bg-primary-soft/40" : "border-border hover:bg-surface-2")}>
                      <button type="button" onClick={() => onOpen(c.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                        <span className="size-14 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {c.thumbnail && <img src={c.thumbnail} alt="" className="size-full object-cover" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{c.title}</span>
                          <span className="text-xs text-muted">{formatDate(c.updatedAt)}</span>
                        </span>
                      </button>
                      <button type="button" onClick={() => void remove(c.id)} className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted opacity-60 transition hover:bg-danger-soft hover:text-danger group-hover:opacity-100" aria-label={`Delete ${c.title}`}>
                        <Trash2 className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Renders an SVG element to a small JPEG data URL for gallery thumbnails. */
export async function svgThumbnail(svg: SVGSVGElement | null, width = 360): Promise<string> {
  if (!svg) return "";
  try {
    const clone = svg.cloneNode(true) as SVGSVGElement;
    const vb = svg.viewBox.baseVal;
    const w = vb?.width || svg.clientWidth || 800;
    const h = vb?.height || svg.clientHeight || 600;
    clone.setAttribute("width", String(w));
    clone.setAttribute("height", String(h));
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
    const img = new Image();
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error("thumb"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = Math.round((width * h) / w);
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#FFFFFF";
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.78);
  } catch {
    return "";
  }
}

/** Downloads a data URL or Blob as a file. */
export function downloadFile(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Renders an SVG element to a full-size PNG and downloads it. */
export async function exportSvgPng(svg: SVGSVGElement | null, filename: string, scale = 2) {
  const thumb = await svgThumbnail(svg, (svg?.viewBox.baseVal.width || 800) * scale);
  if (thumb) downloadFile(thumb, filename.replace(/\.png$/, ".jpg"));
}

export function safeFileName(title: string) {
  return (title.trim() || "lucous").replace(/[^\w\- ]+/g, "").replace(/\s+/g, "-").slice(0, 60) || "lucous";
}
