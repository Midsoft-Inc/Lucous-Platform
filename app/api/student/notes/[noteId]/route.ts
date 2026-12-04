import { z } from "zod";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { isObjectId } from "@/lib/validators";
import { Note, NOTE_COLORS } from "@/models";

const Schema = z
  .object({
    text: z.string().trim().min(1).max(5000),
    color: z.enum(NOTE_COLORS),
    pinned: z.boolean(),
  })
  .partial();

export const PATCH = route<{ noteId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  if (!isObjectId(params.noteId)) throw Errors.notFound("Note not found");
  const body = await parseBody(req, Schema);
  const note = await Note.findOneAndUpdate({ _id: params.noteId, user: user.id }, { $set: body }, { new: true }).lean();
  if (!note) throw Errors.notFound("Note not found");
  return ok({ id: String(note._id), text: note.text, color: note.color, pinned: note.pinned, updatedAt: note.updatedAt.toISOString() });
});

export const DELETE = route<{ noteId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  if (!isObjectId(params.noteId)) throw Errors.notFound("Note not found");
  const res = await Note.deleteOne({ _id: params.noteId, user: user.id });
  if (!res.deletedCount) throw Errors.notFound("Note not found");
  return ok({ deleted: true });
});
