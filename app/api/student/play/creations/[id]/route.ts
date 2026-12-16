import { Errors, ok, parseBody, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { creationToView, CreationBody } from "@/lib/play/creations";
import { rateLimit } from "@/lib/rate-limit";
import { isObjectId } from "@/lib/validators";
import { Creation } from "@/models";

export const dynamic = "force-dynamic";

export const GET = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  if (!isObjectId(params.id)) throw Errors.notFound("Creation not found");
  const doc = await Creation.findOne({ _id: params.id, user: user.id }).lean();
  if (!doc) throw Errors.notFound("Creation not found");
  return ok({ creation: creationToView(doc, true) });
});

const PatchSchema = CreationBody.omit({ kind: true });

export const PATCH = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  if (!isObjectId(params.id)) throw Errors.notFound("Creation not found");
  await rateLimit({ key: `creations-save:${user.id}`, limit: 240, windowSec: 10 * 60 });
  const body = await parseBody(req, PatchSchema);
  const doc = await Creation.findOneAndUpdate({ _id: params.id, user: user.id }, { $set: body }, { new: true }).select("-data").lean();
  if (!doc) throw Errors.notFound("Creation not found");
  return ok({ creation: creationToView(doc, false) });
});

export const DELETE = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  if (!isObjectId(params.id)) throw Errors.notFound("Creation not found");
  const res = await Creation.deleteOne({ _id: params.id, user: user.id });
  if (!res.deletedCount) throw Errors.notFound("Creation not found");
  return ok({ deleted: true });
});
