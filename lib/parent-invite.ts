import { createHmac, randomInt } from "crypto";
import type { Types } from "mongoose";
import { ApiError, Errors } from "@/lib/api";
import { env } from "@/lib/env";
import { ParentInvite } from "@/models/ParentInvite";
import { User } from "@/models/User";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

const normalise = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, "");
const hash = (code: string) => createHmac("sha256", env.JWT_SECRET).update(`parent-invite:${normalise(code)}`).digest("hex");

/** Creates a fresh invite (replacing any unused one) and returns the plain code, e.g. "K7QM-4XPA". */
export async function createParentInvite(studentId: string | Types.ObjectId) {
  await ParentInvite.deleteMany({ student: studentId, usedAt: { $exists: false } });
  const raw = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  const expiresAt = new Date(Date.now() + TTL_MS);
  await ParentInvite.create({ codeHash: hash(raw), student: studentId, expiresAt });
  return { code: `${raw.slice(0, 4)}-${raw.slice(4)}`, expiresAt };
}

/** Atomically consumes an invite and links the child to the parent. Returns the child's id. */
export async function redeemParentInvite(code: string, parentId: string | Types.ObjectId) {
  if (normalise(code).length !== 8) throw Errors.badRequest("Enter the 8-character invite code");
  const invite = await ParentInvite.findOneAndUpdate(
    { codeHash: hash(code), usedAt: { $exists: false }, expiresAt: { $gt: new Date() } },
    { $set: { usedAt: new Date(), usedBy: parentId } },
    { new: true },
  );
  if (!invite) throw new ApiError(400, "This invite code is invalid or has expired. Ask your child to create a new one.", "INVITE_INVALID");
  const child = await User.findOne({ _id: invite.student, role: "STUDENT" }).select("_id name").lean();
  if (!child) throw Errors.notFound("Student not found");
  await User.updateOne({ _id: parentId }, { $addToSet: { parentOf: child._id } });
  return child;
}

/** Throws unless the parent is linked to this child. */
export function assertParentOf(parent: { role: string; parentOf: string[] }, childId: string) {
  if (parent.role === "ADMIN") return;
  if (parent.role !== "PARENT" || !parent.parentOf.includes(childId)) throw Errors.forbidden("This child isn't linked to your account");
}
