import { Errors, ok, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { generateInitialPassword, hashPassword } from "@/lib/auth/password";
import { requireUser } from "@/lib/auth/session";
import { sendEmail } from "@/lib/email/mailer";
import { credentialsEmail } from "@/lib/email/templates";
import { isObjectId } from "@/lib/validators";
import { User } from "@/models";

/** Issue a temporary password (forced change on next login) and sign the user out everywhere. */
export const POST = route<{ userId: string }>(async (req, { params }) => {
  const admin = await requireUser(req, { roles: ["ADMIN"] });
  if (!isObjectId(params.userId)) throw Errors.notFound("User not found");
  const user = await User.findById(params.userId);
  if (!user) throw Errors.notFound("User not found");

  const password = generateInitialPassword(user.name);
  user.passwordHash = await hashPassword(password);
  user.mustChangePassword = true;
  user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  await user.save();

  const emailed = user.email
    ? await sendEmail({ to: user.email, ...credentialsEmail({ name: user.name, loginId: user.email, password, learnerId: user.learnerId, reason: "reset" }) })
    : false;
  await audit({ action: "user.password_reset", actor: admin.id, actorRole: "ADMIN", entityType: "User", entityId: user._id, meta: { emailed } });
  return ok({ password, emailed });
});
