import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, getClientIp, parseBody, route, type ApiResponse } from "@/lib/api";
import { audit } from "@/lib/audit";
import { hashPassword } from "@/lib/auth/password";
import { setSessionCookie, toSessionUser } from "@/lib/auth/session";
import { redeemParentInvite } from "@/lib/parent-invite";
import { rateLimit } from "@/lib/rate-limit";
import { emailSchema, indianPhoneSchema, passwordSchema, personNameSchema, usernameSchema } from "@/lib/validators";
import { User } from "@/models";

const Schema = z
  .object({
    code: z.string().trim().min(8).max(12),
    name: personNameSchema,
    username: usernameSchema,
    email: z.union([emailSchema, z.literal("")]).optional(),
    phone: z.union([indianPhoneSchema, z.literal("")]).optional(),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { message: "Passwords don't match", path: ["confirmPassword"] });

/** Creates a parent account from a child's invite code and signs the parent in. */
export const POST = route(async (req) => {
  const ip = getClientIp(req);
  await rateLimit({ key: `parent-signup:${ip}`, limit: 10, windowSec: 60 * 60 });
  const body = await parseBody(req, Schema);

  if (await User.exists({ username: body.username })) {
    throw new ApiError(409, "That username is taken. Please choose another.", "USERNAME_TAKEN");
  }
  if (body.email && (await User.exists({ email: body.email }))) {
    throw new ApiError(409, "That email is already registered. Sign in instead and link your child from your dashboard.", "EMAIL_TAKEN");
  }

  const parent = await User.create({
    role: "PARENT",
    name: body.name,
    username: body.username,
    email: body.email || undefined,
    phone: body.phone || "",
    passwordHash: await hashPassword(body.password),
  });
  try {
    await redeemParentInvite(body.code, parent._id);
  } catch (err) {
    // Don't leave an orphan account behind if the code was bad.
    await User.deleteOne({ _id: parent._id });
    throw err;
  }

  const fresh = await User.findById(parent._id).lean();
  const sessionUser = toSessionUser(fresh!);
  const res = NextResponse.json<ApiResponse<{ redirectTo: string }>>({ success: true, data: { redirectTo: "/lms/parent" }, error: null });
  await setSessionCookie(res, sessionUser);
  await audit({ action: "parent.signup", actor: parent._id, actorRole: "PARENT", ip });
  return res;
});
