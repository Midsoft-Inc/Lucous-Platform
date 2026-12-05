import { createHmac, randomBytes, randomInt, timingSafeEqual } from "crypto";
import { ApiError, Errors } from "@/lib/api";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/email/mailer";
import { otpEmail } from "@/lib/email/templates";
import { Otp, type OtpPurpose } from "@/models/Otp";

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const VERIFICATION_TOKEN_TTL_MS = 30 * 60 * 1000;
const PURGE_AFTER_MS = 60 * 60 * 1000;

function hmac(value: string) {
  return createHmac("sha256", env.JWT_SECRET).update(value).digest("hex");
}

function hashCode(email: string, purpose: OtpPurpose, code: string) {
  return hmac(`otp:${purpose}:${email}:${code}`);
}

function hashToken(token: string) {
  return hmac(`otp-token:${token}`);
}

function safeEqualHex(a: string, b: string) {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/**
 * Generates a 6-digit OTP, stores only its hash and emails it.
 * Enforces a 60-second resend cooldown per email + purpose.
 */
export async function issueOtp(email: string, purpose: OtpPurpose, { sendMail = true } = {}) {
  const now = Date.now();
  const existing = await Otp.findOne({ email, purpose }).lean();
  if (existing && now - new Date(existing.lastSentAt).getTime() < OTP_RESEND_COOLDOWN_MS) {
    const wait = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - new Date(existing.lastSentAt).getTime())) / 1000);
    throw Errors.tooMany(`Please wait ${wait}s before requesting a new code`, wait);
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const expiresAt = new Date(now + OTP_TTL_MS);
  await Otp.findOneAndUpdate(
    { email, purpose },
    {
      $set: {
        codeHash: hashCode(email, purpose, code),
        attempts: 0,
        lastSentAt: new Date(now),
        expiresAt,
        purgeAt: new Date(now + PURGE_AFTER_MS),
      },
      $unset: { verifiedAt: 1, verificationTokenHash: 1, verificationTokenExpiresAt: 1, consumedAt: 1 },
    },
    { upsert: true },
  );

  if (sendMail) {
    const message = otpEmail(code, purpose);
    const sent = await sendEmail({ to: email, ...message });
    if (!sent) throw new ApiError(502, "We couldn't send the email right now. Please try again.", "EMAIL_FAILED");
  }

  return { expiresAt, resendAfterSeconds: OTP_RESEND_COOLDOWN_MS / 1000 };
}

/**
 * Checks a code. Each check consumes one of the 5 attempts (atomically) before
 * comparing, so parallel guesses cannot exceed the limit. On success returns a
 * short-lived verification token proving the email was verified.
 */
export async function verifyOtp(email: string, purpose: OtpPurpose, code: string) {
  const now = new Date();
  const doc = await Otp.findOneAndUpdate(
    { email, purpose, attempts: { $lt: OTP_MAX_ATTEMPTS }, expiresAt: { $gt: now } },
    { $inc: { attempts: 1 } },
    { new: true },
  );

  if (!doc) {
    const stale = await Otp.findOne({ email, purpose }).lean();
    if (!stale) throw Errors.badRequest("No code was requested for this email. Please request a new one.");
    if (stale.attempts >= OTP_MAX_ATTEMPTS) {
      throw new ApiError(429, "Too many incorrect attempts. Please request a new code.", "OTP_LOCKED");
    }
    throw new ApiError(400, "This code has expired. Please request a new one.", "OTP_EXPIRED");
  }

  if (!safeEqualHex(doc.codeHash, hashCode(email, purpose, code))) {
    const remaining = OTP_MAX_ATTEMPTS - doc.attempts;
    throw new ApiError(
      400,
      remaining > 0
        ? `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} left.`
        : "Too many incorrect attempts. Please request a new code.",
      remaining > 0 ? "OTP_INVALID" : "OTP_LOCKED",
      { remaining },
    );
  }

  const token = randomBytes(32).toString("base64url");
  doc.verifiedAt = now;
  doc.verificationTokenHash = hashToken(token);
  doc.verificationTokenExpiresAt = new Date(now.getTime() + VERIFICATION_TOKEN_TTL_MS);
  // Invalidate the code itself so it can't be replayed.
  doc.attempts = OTP_MAX_ATTEMPTS;
  await doc.save();

  return { verificationToken: token, expiresAt: doc.verificationTokenExpiresAt };
}

/** Checks a verification token without consuming it (e.g. checkout retries). */
export async function assertVerificationToken(email: string, purpose: OtpPurpose, token: string) {
  const doc = await Otp.findOne({
    email,
    purpose,
    verificationTokenHash: hashToken(token),
    verificationTokenExpiresAt: { $gt: new Date() },
    consumedAt: { $exists: false },
  }).lean();
  if (!doc) throw new ApiError(401, "Email verification expired. Please verify your email again.", "OTP_TOKEN_INVALID");
}

/** Atomically consumes a verification token (single use). */
export async function consumeVerificationToken(email: string, purpose: OtpPurpose, token: string) {
  const doc = await Otp.findOneAndUpdate(
    {
      email,
      purpose,
      verificationTokenHash: hashToken(token),
      verificationTokenExpiresAt: { $gt: new Date() },
      consumedAt: { $exists: false },
    },
    { $set: { consumedAt: new Date() } },
  );
  if (!doc) throw new ApiError(401, "Email verification expired. Please verify your email again.", "OTP_TOKEN_INVALID");
}

/**
 * Issues a checkout verification token without sending a code, for an email
 * that is already proven (it belongs to an existing student account, verified
 * when that account was first created). Same token format, lifetime and checks
 * as a token earned by typing a code, so checkout treats both identically.
 */
export async function issueTrustedVerification(email: string, purpose: OtpPurpose) {
  const now = new Date();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now.getTime() + VERIFICATION_TOKEN_TTL_MS);
  await Otp.findOneAndUpdate(
    { email, purpose },
    {
      $set: {
        codeHash: hmac(`trusted:${randomBytes(16).toString("hex")}`), // no usable code
        attempts: OTP_MAX_ATTEMPTS,
        lastSentAt: new Date(0), // never blocks sending a real code later
        expiresAt: now,
        verifiedAt: now,
        verificationTokenHash: hashToken(token),
        verificationTokenExpiresAt: expiresAt,
        purgeAt: new Date(now.getTime() + PURGE_AFTER_MS),
      },
      $unset: { consumedAt: 1 },
    },
    { upsert: true },
  );
  return { verificationToken: token, expiresAt };
}
