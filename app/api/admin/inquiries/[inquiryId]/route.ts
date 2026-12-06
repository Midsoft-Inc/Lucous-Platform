import { z } from "zod";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { connectDB } from "@/lib/db";
import { isObjectId } from "@/lib/validators";
import { INQUIRY_STATUSES, Inquiry } from "@/models";

const Schema = z
  .object({
    status: z.enum(INQUIRY_STATUSES),
    adminNote: z.string().trim().max(2000),
  })
  .partial();

async function loadInquiry(id: string) {
  if (!isObjectId(id)) throw Errors.notFound("Response not found");
  await connectDB();
  const doc = await Inquiry.findById(id);
  if (!doc) throw Errors.notFound("Response not found");
  return doc;
}

/** Update a form response's follow-up status or internal note. */
export const PATCH = route<{ inquiryId: string }>(async (req, { params }) => {
  const admin = await requireUser(req, { roles: ["ADMIN"] });
  const doc = await loadInquiry(params.inquiryId);
  const body = await parseBody(req, Schema);
  if (body.status) doc.status = body.status;
  if (body.adminNote !== undefined) doc.adminNote = body.adminNote;
  await doc.save();
  await audit({ action: "inquiry.updated", actor: admin.id, actorRole: "ADMIN", entityType: "Inquiry", entityId: doc._id, meta: { fields: Object.keys(body) } });
  return ok({ status: doc.status });
});

export const DELETE = route<{ inquiryId: string }>(async (req, { params }) => {
  const admin = await requireUser(req, { roles: ["ADMIN"] });
  const doc = await loadInquiry(params.inquiryId);
  await doc.deleteOne();
  await audit({ action: "inquiry.deleted", actor: admin.id, actorRole: "ADMIN", entityType: "Inquiry", entityId: doc._id, meta: { kind: doc.kind, email: doc.email } });
  return ok({ deleted: true });
});
