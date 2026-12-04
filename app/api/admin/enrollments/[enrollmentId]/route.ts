import { z } from "zod";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { isObjectId } from "@/lib/validators";
import { Course, Enrollment } from "@/models";

async function load(id: string) {
  if (!isObjectId(id)) throw Errors.notFound("Enrollment not found");
  const e = await Enrollment.findById(id);
  if (!e) throw Errors.notFound("Enrollment not found");
  return e;
}

/** Unenrol (REVOKED), reactivate (ACTIVE) or clear a refund flag. */
export const PATCH = route<{ enrollmentId: string }>(async (req, { params }) => {
  const admin = await requireUser(req, { roles: ["ADMIN"] });
  const e = await load(params.enrollmentId);
  const { status } = await parseBody(req, z.object({ status: z.enum(["ACTIVE", "REVOKED"]) }));
  const before = e.status;
  e.status = status;
  await e.save();
  if (before === "ACTIVE" && status !== "ACTIVE") await Course.updateOne({ _id: e.course, enrollmentCount: { $gt: 0 } }, { $inc: { enrollmentCount: -1 } });
  if (before !== "ACTIVE" && status === "ACTIVE") await Course.updateOne({ _id: e.course }, { $inc: { enrollmentCount: 1 } });
  await audit({ action: `enrollment.${status === "ACTIVE" ? "reactivated" : "revoked"}`, actor: admin.id, actorRole: "ADMIN", entityType: "Enrollment", entityId: e._id });
  return ok({ status });
});

/** Delete the enrolment record entirely (progress is kept in case they re-enrol). */
export const DELETE = route<{ enrollmentId: string }>(async (req, { params }) => {
  const admin = await requireUser(req, { roles: ["ADMIN"] });
  const e = await load(params.enrollmentId);
  if (e.status === "ACTIVE") await Course.updateOne({ _id: e.course, enrollmentCount: { $gt: 0 } }, { $inc: { enrollmentCount: -1 } });
  await e.deleteOne();
  await audit({ action: "enrollment.deleted", actor: admin.id, actorRole: "ADMIN", entityType: "Enrollment", entityId: e._id });
  return ok({ deleted: true });
});
