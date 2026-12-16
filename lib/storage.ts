import { promises as fs } from "fs";
import path from "path";
import { v2 as cloudinary } from "cloudinary";
import { mimeFor } from "@/lib/mime";

/**
 * Storage service. Keys look like "submissions/<user>/<id>.pdf".
 *
 * - `private` files (submissions, assignment PDFs, HTML games) are never exposed
 *   by URL; the app streams them through routes that check access first.
 * - `public` files (avatars, course thumbnails) get a stable URL.
 *
 * Drivers: "cloudinary" (production) and "local" (development: files live in
 * LOCAL_UPLOAD_DIR, default ./.uploads, outside /public).
 */
export type Visibility = "private" | "public";
export type StoredFile = { key: string; url: string | null };

interface Driver {
  put(key: string, data: Buffer, visibility: Visibility): Promise<StoredFile>;
  get(key: string, visibility: Visibility): Promise<Buffer | null>;
  remove(key: string, visibility: Visibility): Promise<void>;
  removePrefix(prefix: string, visibility: Visibility): Promise<void>;
}

/** Rejects traversal and odd characters; returns a normalised key. */
export function safeKey(key: string) {
  const normalised = path.posix.normalize(key.replace(/\\/g, "/")).replace(/^\/+/, "");
  if (!normalised || normalised.startsWith("..") || normalised.includes("/../") || !/^[A-Za-z0-9._\-/ ]+$/.test(normalised)) {
    throw new Error(`Invalid storage key: ${key}`);
  }
  return normalised;
}

// ── Local driver ──────────────────────────────────────────────────────
const localRoot = () => path.resolve(process.env.LOCAL_UPLOAD_DIR || ".uploads");

const localDriver: Driver = {
  async put(key, data, visibility) {
    const file = path.join(localRoot(), visibility, key);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, data);
    return { key, url: visibility === "public" ? `/api/files/public/${key}` : null };
  },
  async get(key, visibility) {
    try {
      return await fs.readFile(path.join(localRoot(), visibility, key));
    } catch {
      return null;
    }
  },
  async remove(key, visibility) {
    await fs.rm(path.join(localRoot(), visibility, key), { force: true });
  },
  async removePrefix(prefix, visibility) {
    await fs.rm(path.join(localRoot(), visibility, prefix), { recursive: true, force: true });
  },
};

// ── Cloudinary driver ─────────────────────────────────────────────────
let cloudinaryConfigured = false;
function cld() {
  if (!cloudinaryConfigured) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    cloudinaryConfigured = true;
  }
  return cloudinary;
}
const folder = () => (process.env.CLOUDINARY_FOLDER || "lucous").replace(/\/+$/, "");
const IMAGE_EXT = /\.(png|jpe?g|webp|gif)$/i;

/** Public images use the image pipeline (transformations, next/image); everything else is raw. */
function cldTarget(key: string, visibility: Visibility) {
  const isImage = visibility === "public" && IMAGE_EXT.test(key);
  return {
    // Image public ids omit the extension; raw ones keep it.
    publicId: `${folder()}/${visibility}/${isImage ? key.replace(IMAGE_EXT, "") : key}`,
    resourceType: (isImage ? "image" : "raw") as "image" | "raw",
    type: visibility === "public" ? "upload" : "authenticated",
  };
}

const cloudinaryDriver: Driver = {
  async put(key, data, visibility) {
    const t = cldTarget(key, visibility);
    const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
      cld()
        .uploader.upload_stream(
          { public_id: t.publicId, resource_type: t.resourceType, type: t.type, overwrite: true, invalidate: true },
          (err, res) => (err || !res ? reject(err ?? new Error("Upload failed")) : resolve(res)),
        )
        .end(data);
    });
    return { key, url: visibility === "public" ? result.secure_url : null };
  },
  async get(key, visibility) {
    const t = cldTarget(key, visibility);
    // Private files go through the signed download API: signed *delivery* URLs are
    // refused (401 "deny or ACL failure") for PDFs when the account restricts PDF delivery.
    const url =
      t.type === "authenticated"
        ? cld().utils.private_download_url(t.publicId, "", { resource_type: t.resourceType, type: t.type, expires_at: Math.floor(Date.now() / 1000) + 300 })
        : cld().url(t.publicId, { resource_type: t.resourceType, type: t.type, secure: true });
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      console.error(`[lucous:storage] cloudinary get ${res.status} for ${key}: ${res.headers.get("x-cld-error") ?? ""}`);
      return null;
    }
    return Buffer.from(await res.arrayBuffer());
  },
  async remove(key, visibility) {
    const t = cldTarget(key, visibility);
    await cld().uploader.destroy(t.publicId, { resource_type: t.resourceType, type: t.type, invalidate: true });
  },
  async removePrefix(prefix, visibility) {
    const t = cldTarget(prefix, visibility);
    await cld().api.delete_resources_by_prefix(t.publicId, { resource_type: "raw", type: t.type });
  },
};

function driver(): Driver {
  const name = process.env.STORAGE_DRIVER || (process.env.CLOUDINARY_CLOUD_NAME ? "cloudinary" : "local");
  if (name === "cloudinary") return cloudinaryDriver;
  if (name === "local") {
    if (process.env.VERCEL) console.warn("[lucous:storage] local storage is not persistent on Vercel; use STORAGE_DRIVER=cloudinary");
    return localDriver;
  }
  throw new Error(`Unknown STORAGE_DRIVER "${name}". Use "cloudinary" or "local".`);
}

export const storage = {
  put: (key: string, data: Buffer, visibility: Visibility = "private") => driver().put(safeKey(key), data, visibility),
  get: (key: string, visibility: Visibility = "private") => driver().get(safeKey(key), visibility),
  remove: (key: string, visibility: Visibility = "private") => driver().remove(safeKey(key), visibility),
  removePrefix: (prefix: string, visibility: Visibility = "private") => driver().removePrefix(safeKey(prefix), visibility),
  contentType: mimeFor,
};
