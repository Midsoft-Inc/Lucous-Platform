import bcrypt from "bcryptjs";
import { randomInt } from "crypto";

const ROUNDS = 12;

export function hashPassword(plain: string) {
  return bcrypt.hash(plain, ROUNDS);
}

export function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

let dummyHashPromise: Promise<string> | null = null;

/**
 * A real bcrypt hash of a random value. Comparing against it when no user is
 * found keeps login timing the same for existing and unknown accounts.
 */
export function dummyHash() {
  dummyHashPromise ??= bcrypt.hash(`lucous-dummy-${randomInt(0, 1e9)}`, ROUNDS);
  return dummyHashPromise;
}

/**
 * Initial password for auto-created students: "FirstName@" + 5 random digits,
 * e.g. "Rahul@48213". Users are forced to change it on first login.
 */
export function generateInitialPassword(fullName: string) {
  const first = (fullName.trim().split(/\s+/)[0] ?? "").replace(/[^\p{L}]/gu, "");
  const ascii = first.normalize("NFKD").replace(/[^A-Za-z]/g, "");
  const base = ascii.length >= 2 ? ascii : "Learner";
  const name = base.charAt(0).toUpperCase() + base.slice(1).toLowerCase();
  const digits = String(randomInt(0, 100_000)).padStart(5, "0");
  return `${name}@${digits}`;
}
