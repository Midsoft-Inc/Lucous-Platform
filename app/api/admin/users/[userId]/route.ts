import { z } from "zod";
import { ApiError, Errors, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { emailSchema, indianPhoneSchema, isObjectId, personNameSchema, usernameSchema } from "@/lib/validators";
import { Course, Enrollment, GameScore, LessonProgress, Payment, Submission, User } from "@/models";

const Schema = z
  .object({
    name: personNameSchema,
    email: z.union([emailSchema, z.literal("")]),
    username: z.union([usernameSchema, z.literal("")]),
    phone: z.union([indianPhoneSchema, z.literal("")]),
    role: z.enum(["ADMIN", "TEACHER", "STUDENT", "PARENT"]),
    isActive: z.boolean(),
    bio: z.string().trim().max(1000),
  })
  .partial();

async function loadTarget(userId: string) {
  if (!isObjectId(userId)) throw Errors.notFound("User not found");
  const user = await User.findById(userId);
  if (!user) throw Errors.notFound("User not found");
  return user;
}

export const PATCH = route<{ userId: string }>(async (req, { params }) => {
  const admin = await requireUser(req, { roles: ["ADMIN"] });
  const user = await loadTarget(params.userId);
  const body = await parseBody(req, Schema);

  if (user.id === admin.id && (body.isActive === false || (body.role && body.role !== "ADMIN"))) {
    throw Errors.badRequest("You can't deactivate or demote your own account");
  }
  if (body.email && body.email !== user.email && (await User.exists({ email: body.email, _id: { $ne: user._id } }))) {
    throw new ApiError(409, "That email is already registered", "EMAIL_TAKEN");
  }
  if (body.username && body.username !== user.username && (await User.exists({ username: body.username, _id: { $ne: user._id } }))) {
    throw new ApiError(409, "That username is taken", "USERNAME_TAKEN");
  }

  if (body.name !== undefined) user.name = body.name;
  if (body.phone !== undefined) user.phone = body.phone;
  if (body.bio !== undefined) user.bio = body.bio;
  if (body.email !== undefined) user.set("email", body.email || undefined);
  if (body.username !== undefined) user.set("username", body.username || undefined);
  if (body.role !== undefined) user.role = body.role;
  if (body.isActive !== undefined && body.isActive !== user.isActive) {
    user.isActive = body.isActive;
    // Deactivation signs the user out everywhere.
    if (!body.isActive) user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  }
  if (user.role === "PARENT" ? !user.username : !user.email) {
    throw Errors.badRequest(user.role === "PARENT" ? "Parents need a username" : "This role needs an email");
  }
  await user.save();
  await audit({ action: "user.updated", actor: admin.id, actorRole: "ADMIN", entityType: "User", entityId: user._id, meta: { fields: Object.keys(body) } });
  return ok({ id: user.id });
});

/** Permanently delete a user with no learning or payment history (otherwise deactivate). */
export const DELETE = route<{ userId: string }>(async (req, { params }) => {
  const admin = await requireUser(req, { roles: ["ADMIN"] });
  const user = await loadTarget(params.userId);
  if (user.id === admin.id) throw Errors.badRequest("You can't delete your own account");

  const inUse =
    (await Payment.exists({ $or: [{ user: user._id }, ...(user.email ? [{ email: user.email, status: { $in: ["paid", "refunded"] } }] : [])] })) ||
    (await Submission.exists({ user: user._id })) ||
    (await Course.exists({ teacher: user._id }));
  if (inUse) throw new ApiError(409, "This user has payments, submissions or courses. Deactivate them instead.", "USER_IN_USE");

  await Promise.all([
    Enrollment.deleteMany({ user: user._id }),
    LessonProgress.deleteMany({ user: user._id }),
    GameScore.deleteMany({ user: user._id }),
    User.updateMany({ parentOf: user._id }, { $pull: { parentOf: user._id } }),
  ]);
  await user.deleteOne();
  await audit({ action: "user.deleted", actor: admin.id, actorRole: "ADMIN", entityType: "User", entityId: user._id, meta: { name: user.name, role: user.role } });
  return ok({ deleted: true });
});
