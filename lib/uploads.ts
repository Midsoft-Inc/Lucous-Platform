import { Errors } from "@/lib/api";

export type UploadKind = "pdf" | "png" | "jpg" | "webp" | "html" | "zip";

const MIME: Record<UploadKind, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  html: "text/html",
  zip: "application/zip",
};

/** Detects the real file type from its first bytes (never trust the filename or browser MIME). */
export function sniff(buf: Buffer): UploadKind | null {
  if (buf.length >= 5 && buf.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length >= 12 && buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) return "zip";
  const head = buf.subarray(0, 512).toString("utf8").replace(/^﻿/, "").trimStart().toLowerCase();
  if (head.startsWith("<!doctype html") || head.startsWith("<html") || head.startsWith("<head") || head.startsWith("<body")) return "html";
  return null;
}

export type ValidatedUpload = { buffer: Buffer; kind: UploadKind; mime: string; name: string; size: number };

/**
 * Reads a file from multipart form data and validates size + real type.
 * Throws a 400 ApiError with a user-friendly message on failure.
 */
export async function readUpload(
  form: FormData,
  field: string,
  opts: { allowed: UploadKind[]; maxBytes: number; label?: string },
): Promise<ValidatedUpload> {
  const file = form.get(field);
  const label = opts.label ?? "file";
  if (!file || typeof file === "string") throw Errors.badRequest(`Please choose a ${label} to upload`);
  if (file.size === 0) throw Errors.badRequest(`The ${label} is empty`);
  if (file.size > opts.maxBytes) {
    throw Errors.badRequest(`The ${label} is too large (max ${Math.round(opts.maxBytes / 1024 / 1024)} MB)`);
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const kind = sniff(buffer);
  if (!kind || !opts.allowed.includes(kind)) {
    throw Errors.badRequest(`Unsupported ${label} type. Allowed: ${opts.allowed.map((k) => k.toUpperCase()).join(", ")}`);
  }
  const name = (file.name || `upload.${kind}`).replace(/[^\w.\- ]+/g, "_").slice(0, 120);
  return { buffer, kind, mime: MIME[kind], name, size: buffer.length };
}

export async function readForm(req: Request) {
  try {
    return await req.formData();
  } catch {
    throw Errors.badRequest("Expected a multipart/form-data upload");
  }
}
