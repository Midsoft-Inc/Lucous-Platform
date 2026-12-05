"use client";

import { useRef, useState } from "react";
import { FileUp, Paperclip, X } from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { AssignmentView } from "@/lib/queries/student";
import { api, ClientApiError } from "@/lib/client/api";
import { celebrateBadges } from "@/lib/client/celebrate";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp";
const OK_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"];

type Props = {
  assignmentId: string;
  resubmit?: boolean;
  onUploaded: (assignment: AssignmentView) => void;
};

export function SubmissionUploader({ assignmentId, resubmit, onUploaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState("");
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  function pick(f: File | undefined | null) {
    setError(null);
    if (!f) return;
    if (!OK_TYPES.includes(f.type)) return setError("Please choose a PDF or an image (PNG, JPG, WebP).");
    if (f.size > MAX_BYTES) return setError("That file is larger than 10 MB.");
    setFile(f);
  }

  async function upload() {
    if (!file) return;
    setUploading(true);
    setError(null);
    const body = new FormData();
    body.set("file", file);
    body.set("note", note);
    try {
      const data = await api<{ assignment: AssignmentView; badges: { key: string; name: string; description: string }[] }>(`/api/student/assignments/${assignmentId}/submissions`, {
        method: "POST",
        body,
      });
      toast.success("Submission uploaded", {
        description: data.assignment.latest?.isLate ? "Submitted after the due date — marked late." : "Your teacher will review it soon.",
      });
      celebrateBadges(data.badges);
      setFile(null);
      setNote("");
      onUploaded(data.assignment);
    } catch (err) {
      setError(err instanceof ClientApiError ? err.message : "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pick(e.dataTransfer.files[0]);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-4 text-center sm:py-6 transition-colors",
          dragging ? "border-primary bg-primary-soft/50" : "border-border bg-surface-2/60",
        )}
      >
        {file ? (
          <div className="flex w-full items-center gap-3 rounded-xl bg-surface px-3 py-2 text-left text-sm shadow-soft">
            <Paperclip className="size-4 shrink-0 text-muted" aria-hidden />
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <span className="shrink-0 text-xs text-muted">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
            <button type="button" onClick={() => setFile(null)} className="rounded-full p-1 text-muted hover:bg-text/5" aria-label="Remove file">
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <>
            <FileUp className="size-6 text-muted" aria-hidden />
            <p className="text-sm">
              Drag a file here or{" "}
              <button type="button" onClick={() => inputRef.current?.click()} className="font-medium text-primary underline-offset-2 hover:underline">
                browse
              </button>
            </p>
            <p className="text-xs text-muted">PDF or image · up to 10 MB</p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          aria-label="Choose submission file"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {file && (
        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add a note for your teacher (optional)"
          maxLength={2000}
          className="min-h-[80px]"
          aria-label="Note for your teacher"
        />
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <Button onClick={() => void upload()} disabled={!file} loading={uploading}>
        <FileUp /> {resubmit ? "Submit new version" : "Submit"}
      </Button>
    </div>
  );
}
