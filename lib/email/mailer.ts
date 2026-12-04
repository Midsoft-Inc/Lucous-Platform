import nodemailer, { type Transporter } from "nodemailer";
import { env } from "@/lib/env";

const globalForMail = globalThis as unknown as { __lucousMailer?: Transporter };

function transporter(): Transporter {
  if (!globalForMail.__lucousMailer) {
    const smtp = env.SMTP;
    globalForMail.__lucousMailer = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: { user: smtp.user, pass: smtp.pass },
    });
  }
  return globalForMail.__lucousMailer;
}

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
};

/**
 * Sends an email. Returns false (and logs) on failure instead of throwing, so
 * callers such as payment fulfilment never fail because of SMTP problems.
 */
export async function sendEmail(message: EmailMessage): Promise<boolean> {
  try {
    await transporter().sendMail({ from: env.SMTP.from, ...message });
    return true;
  } catch (err) {
    console.error("[lucous:email] failed to send", { to: message.to, subject: message.subject }, err);
    return false;
  }
}
