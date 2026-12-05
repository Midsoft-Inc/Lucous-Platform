/**
 * Lucous — server-side environment access.
 * Values are read lazily so `next build` works without every secret present;
 * a missing required variable throws at the moment it is first needed.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optional(name: string, fallback = ""): string {
  const value = process.env[name];
  return value && value.trim() !== "" ? value : fallback;
}

export const env = {
  get MONGODB_URI() {
    return required("MONGODB_URI");
  },
  get JWT_SECRET() {
    const secret = required("JWT_SECRET");
    if (secret.length < 32) throw new Error("JWT_SECRET must be at least 32 characters long");
    return secret;
  },
  get SESSION_DAYS() {
    const days = Number(optional("SESSION_DAYS", "7"));
    return Number.isFinite(days) && days > 0 ? days : 7;
  },
  get APP_URL() {
    return optional("NEXT_PUBLIC_APP_URL", "http://localhost:3000").replace(/\/$/, "");
  },
  get RAZORPAY_KEY_ID() {
    return required("RAZORPAY_KEY_ID");
  },
  get RAZORPAY_KEY_SECRET() {
    return required("RAZORPAY_KEY_SECRET");
  },
  get RAZORPAY_WEBHOOK_SECRET() {
    return required("RAZORPAY_WEBHOOK_SECRET");
  },
  get SMTP() {
    return {
      host: required("SMTP_HOST"),
      port: Number(optional("SMTP_PORT", "465")),
      user: required("SMTP_USER"),
      pass: required("SMTP_PASS"),
      from: optional("EMAIL_FROM", "Lucous <no-reply@lucous.in>"),
    };
  },
  get CRON_SECRET() {
    return required("CRON_SECRET");
  },
  /** Console admin (/lms/console/login). Null when either variable is missing. */
  get CONSOLE_ADMIN(): { username: string; password: string } | null {
    const username = optional("ADMIN_USERNAME").trim().toLowerCase();
    const password = optional("ADMIN_PASS");
    return username && password ? { username, password } : null;
  },
  /** Sign-in link used in every email (EMAIL_LOGIN_URL overrides it). */
  get LOGIN_URL() {
    return optional("EMAIL_LOGIN_URL", "https://www.lucous.in/lms/login");
  },
  get isProd() {
    return process.env.NODE_ENV === "production";
  },
};
