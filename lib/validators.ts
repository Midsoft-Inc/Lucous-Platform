import { z } from "zod";

// Shared by server routes and client forms — keep this file free of server-only imports.

export const emailSchema = z
  .string({ required_error: "Email is required" })
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .max(254);

/** Indian mobile number; accepts +91 / 0 prefixes, spaces and dashes. Normalises to +91XXXXXXXXXX. */
export const indianPhoneSchema = z
  .string({ required_error: "Phone number is required" })
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .refine((v) => /^(?:\+91|91|0)?[6-9]\d{9}$/.test(v), "Enter a valid 10-digit Indian mobile number")
  .transform((v) => `+91${v.slice(-10)}`);

export const passwordSchema = z
  .string({ required_error: "Password is required" })
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password is too long")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Password must include at least one letter and one number");

export const learnerIdSchema = z
  .string({ required_error: "Learner ID is required" })
  .trim()
  .toUpperCase()
  .regex(/^LC-\d{4}-\d{6}$/, "Learner ID looks like LC-2026-000123");

export const usernameSchema = z
  .string({ required_error: "Username is required" })
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,40}$/, "Username must be 3–40 characters: letters, numbers, dot, dash or underscore");

export const otpCodeSchema = z
  .string({ required_error: "Enter the 6-digit code" })
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit code");

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export function isObjectId(value: string) {
  return /^[a-f\d]{24}$/i.test(value);
}

export const personNameSchema = z
  .string({ required_error: "Name is required" })
  .trim()
  .min(2, "Name is too short")
  .max(120, "Name is too long")
  .regex(/^[\p{L}\p{M}][\p{L}\p{M}\s.'-]*$/u, "Name can only contain letters, spaces, dots and hyphens");
