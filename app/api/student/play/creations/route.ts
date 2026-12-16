import { z } from "zod";
import { Errors, ok, parseBody, parseQuery, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { creationToView, CreationBody } from "@/lib/play/creations";
import { rateLimit } from "@/lib/rate-limit";
import { Creation, CREATION_KINDS } from "@/models";

export const dynamic = "force-dynamic";

const MAX_CREATIONS = 300;

/** My creations, newest first: metadata and thumbnail, plus data when `full=1`. */
export const GET = route(async (req) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  const q = parseQuery(req, z.object({ kind: z.enum(CREATION_KINDS).optional(), full: z.literal("1").optional() }));
  const query = Creation.find({ user: user.id, ...(q.kind ? { kind: q.kind } : {}) })
    .sort({ updatedAt: -1 })
    .limit(MAX_CREATIONS);
  const rows = await (q.full ? query : query.select("-data")).lean();
  return ok({ creations: rows.map((r) => creationToView(r, Boolean(q.full))) });
});

const CreateSchema = CreationBody.required({ kind: true, title: true, data: true });

export const POST = route(async (req) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  await rateLimit({ key: `creations:${user.id}`, limit: 60, windowSec: 10 * 60 });
  const body = await parseBody(req, CreateSchema);
  if ((await Creation.countDocuments({ user: user.id })) >= MAX_CREATIONS) {
    throw Errors.badRequest(`You can keep up to ${MAX_CREATIONS} creations. Delete an old one first.`);
  }
  const doc = await Creation.create({ user: user.id, ...body });
  return ok({ creation: creationToView(doc.toObject(), true) }, { status: 201 });
});
