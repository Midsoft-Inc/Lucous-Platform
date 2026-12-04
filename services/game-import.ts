import path from "path";
import { unzipSync } from "fflate";
import { Errors } from "@/lib/api";
import { isKnownType } from "@/lib/mime";
import { storage } from "@/lib/storage";
import type { ValidatedUpload } from "@/lib/uploads";

const MAX_FILES = 500;
const MAX_UNZIPPED = 60 * 1024 * 1024;
const IGNORED = /(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db|\.git)(\/|$)/;

/**
 * Stores an uploaded HTML game. A single .html becomes index.html; a .zip is
 * unpacked (zip-slip safe, size/count limited, unknown file types dropped) and
 * must contain an index.html at its root or inside one top-level folder.
 * Files go to a fresh versioned prefix so the previous version keeps working
 * until the lesson is switched over.
 */
export async function importGame(lessonId: string, upload: ValidatedUpload) {
  const prefix = `games/${lessonId}/${Date.now().toString(36)}`;

  if (upload.kind === "html") {
    await storage.put(`${prefix}/index.html`, upload.buffer, "private");
    return { prefix, entry: "index.html", fileCount: 1, skipped: [] as string[] };
  }

  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(new Uint8Array(upload.buffer), {
      filter: (f) => !f.name.endsWith("/") && f.originalSize <= MAX_UNZIPPED,
    });
  } catch {
    throw Errors.badRequest("That zip file couldn't be read. Please re-export it and try again.");
  }

  const files = Object.entries(entries).filter(([name]) => !IGNORED.test(name));
  if (files.length === 0) throw Errors.badRequest("The zip file is empty");
  if (files.length > MAX_FILES) throw Errors.badRequest(`Games can contain at most ${MAX_FILES} files`);
  const total = files.reduce((n, [, data]) => n + data.length, 0);
  if (total > MAX_UNZIPPED) throw Errors.badRequest("The unzipped game is larger than 60 MB");

  // Normalise paths and reject anything escaping the game folder.
  const normalised: { rel: string; data: Uint8Array }[] = [];
  const skipped: string[] = [];
  for (const [name, data] of files) {
    const rel = path.posix.normalize(name.replace(/\\/g, "/")).replace(/^\/+/, "");
    if (!rel || rel.startsWith("..") || rel.includes("/../")) throw Errors.badRequest(`Unsafe path in zip: ${name}`);
    if (!isKnownType(rel) || !/^[A-Za-z0-9._\-/ ]+$/.test(rel)) {
      skipped.push(rel);
      continue;
    }
    normalised.push({ rel, data });
  }

  // Strip a single top-level folder ("my-game/index.html" → "index.html").
  const tops = new Set(normalised.map((f) => f.rel.split("/")[0]));
  const strip = tops.size === 1 && normalised.every((f) => f.rel.includes("/")) ? `${[...tops][0]}/` : "";
  const finalFiles = normalised.map((f) => ({ rel: f.rel.slice(strip.length), data: f.data }));
  if (!finalFiles.some((f) => f.rel.toLowerCase() === "index.html")) {
    throw Errors.badRequest("The zip must contain an index.html at its top level");
  }

  for (const f of finalFiles) {
    await storage.put(`${prefix}/${f.rel}`, Buffer.from(f.data), "private");
  }
  const entry = finalFiles.find((f) => f.rel.toLowerCase() === "index.html")!.rel;
  return { prefix, entry, fileCount: finalFiles.length, skipped };
}
