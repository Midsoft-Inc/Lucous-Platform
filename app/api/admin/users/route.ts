import { z } from "zod";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { generateInitialPassword, hashPassword } from "@/lib/auth/password";
import { requireUser } from "@/lib/auth/session";
import { sendEmail } from "@/lib/email/mailer";
import { credentialsEmail } from "@/lib/email/templates";
import { generateLearnerId } from "@/lib/learner-id";
import { emailSchema, indianPhoneSchema, learnerIdSchema, passwordSchema, personNameSchema, usernameSchema } from "@/lib/validators";
import { User } from "@/models";

const Schema = z
  .object({
    role: z.enum(["ADMIN", "TEACHER", "STUDENT", "PARENT"]),
    name: personNameSchema,
    email: z.union([emailSchema, z.literal("")]).optional(),
    username: z.union([usernameSchema, z.literal("")]).optional(),
    phone: z.union([indianPhoneSchema, z.literal("")]).optional(),
    password: z.union([passwordSchema, z.literal("")]).optional(),
    bio: z.string().trim().max(1000).optional(),
    childLearnerIds: z.array(learnerIdSchema).max(10).optional(),
  })
  .refine((v) => (v.role === "PARENT" ? !!v.username : !!v.email), {
    message: "Parents need a username; everyone else needs an email",
    path: ["email"],
  });

/** Create a user of any role. Returns the temporary password once (also emailed when possible). */
export const POST = route(async (req) => {
  const admin = await requireUser(req, { roles: ["ADMIN"] });
  const body = await parseBody(req, Schema);

  if (body.email && (await User.exists({ email: body.email }))) throw new ApiError(409, "That email is already registered", "EMAIL_TAKEN");
  if (body.username && (await User.exists({ username: body.username }))) throw new ApiError(409, "That username is taken", "USERNAME_TAKEN");

  let parentOf: unknown[] = [];
  if (body.role === "PARENT" && body.childLearnerIds?.length) {
    const kids = await User.find({ learnerId: { $in: body.childLearnerIds }, role: "STUDENT" }).select("_id").lean();
    if (kids.length !== body.childLearnerIds.length) throw new ApiError(400, "One or more Learner IDs weren't found", "CHILD_NOT_FOUND");
    parentOf = kids.map((k) => k._id);
  }

  const password = body.password || generateInitialPassword(body.name);
  const user = await User.create({
    role: body.role,
    name: body.name,
    email: body.email || undefined,
    username: body.username || undefined,
    phone: body.phone || "",
    bio: body.bio ?? "",
    passwordHash: await hashPassword(password),
    mustChangePassword: true,
    learnerId: body.role === "STUDENT" ? await generateLearnerId() : undefined,
    parentOf,
  });

  let emailed = false;
  if (user.email) {
    emailed = await sendEmail({ to: user.email, ...credentialsEmail({ name: user.name, loginId: user.email, password, learnerId: user.learnerId, reason: "created" }) });
  }
  await audit({ action: "user.created", actor: admin.id, actorRole: "ADMIN", entityType: "User", entityId: user._id, meta: { role: user.role } });
  return ok({ id: String(user._id), learnerId: user.learnerId ?? null, password, emailed }, { status: 201 });
});
