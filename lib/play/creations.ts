import { z } from "zod";
import { CREATION_KINDS, type CreationKind } from "@/models/Creation";

/** Creation data is JSON (drawings are stored as a compressed image data URL). */
const MAX_DATA_BYTES = 1_500_000;

export const CreationBody = z
  .object({
    kind: z.enum(CREATION_KINDS),
    title: z.string().trim().min(1, "Give it a title").max(120),
    data: z.record(z.unknown()).refine((d) => JSON.stringify(d).length <= MAX_DATA_BYTES, "This creation is too large to save"),
    thumbnail: z
      .string()
      .max(300_000, "Preview image is too large")
      .refine((s) => s === "" || s.startsWith("data:image/"), "Invalid preview image"),
  })
  .partial();

export type CreationView = {
  id: string;
  kind: CreationKind;
  title: string;
  thumbnail: string;
  updatedAt: string;
  data?: Record<string, unknown>;
};

type Row = { _id: unknown; kind: string; title: string; thumbnail?: string | null; updatedAt: Date; data?: unknown };

export function creationToView(r: Row, withData: boolean): CreationView {
  return {
    id: String(r._id),
    kind: r.kind as CreationKind,
    title: r.title,
    thumbnail: r.thumbnail ?? "",
    updatedAt: new Date(r.updatedAt).toISOString(),
    ...(withData ? { data: (r.data ?? {}) as Record<string, unknown> } : {}),
  };
}
