import { env } from "@/lib/env";

/** HTML-escape user-provided values before interpolating them into templates. */
export function esc(value: string | number | null | undefined) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type LayoutOptions = {
  preheader: string;
  heading: string;
  body: string; // trusted HTML (values already escaped)
  cta?: { label: string; url: string };
  footerNote?: string;
};

/** Branded, table-based layout that renders consistently across email clients. */
export function emailLayout({ preheader, heading, body, cta, footerNote }: LayoutOptions) {
  const appUrl = env.APP_URL;
  const year = new Date().getFullYear();
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="color-scheme" content="light" />
<title>${esc(heading)}</title>
</head>
<body style="margin:0;padding:0;background:#FAFAF9;font-family:Poppins,'Segoe UI',Helvetica,Arial,sans-serif;color:#1C1917;">
<span style="display:none!important;opacity:0;color:transparent;height:0;width:0;overflow:hidden;">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAFAF9;padding:32px 16px;">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
      <tr><td style="padding:0 8px 24px 8px;">
        <a href="${appUrl}" style="text-decoration:none;">
          <img src="${appUrl}/brand/lucous-logo.png" width="150" height="44" alt="Lucous" style="display:block;border:0;outline:none;width:150px;height:auto;" />
        </a>
      </td></tr>
      <tr><td style="background:#FFFFFF;border:1px solid #E7E5E4;border-radius:20px;overflow:hidden;">
        <div style="height:4px;background:linear-gradient(135deg,#C2410C 0%,#F97316 45%,#FDBA74 100%);background-color:#EA580C;"></div>
        <div style="padding:32px 28px;">
          <h1 style="margin:0 0 16px 0;font-family:Poppins,'Segoe UI',Arial,sans-serif;font-weight:700;font-size:26px;line-height:1.2;letter-spacing:-0.5px;">${esc(heading)}</h1>
          <div style="font-size:15px;line-height:1.65;color:#333333;">${body}</div>
          ${
            cta
              ? `<div style="margin-top:28px;"><a href="${esc(cta.url)}" style="display:inline-block;background:#C2410C;color:#FFFFFF;text-decoration:none;padding:13px 26px;border-radius:999px;font-size:14px;font-weight:600;">${esc(cta.label)}</a></div>`
              : ""
          }
        </div>
      </td></tr>
      <tr><td style="padding:24px 8px;font-size:12px;line-height:1.6;color:#57534E;">
        ${footerNote ? `<p style="margin:0 0 8px 0;">${footerNote}</p>` : ""}
        <p style="margin:0;">© ${year} Lucous · Learning that feels like play. · <a href="${appUrl}" style="color:#57534E;">${esc(appUrl.replace(/^https?:\/\//, ""))}</a></p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

export function otpEmail(code: string, purpose: "ENROLL" | "RESET_PASSWORD") {
  const intent = purpose === "ENROLL" ? "verify your email for enrolment" : "reset your Lucous password";
  const subject = purpose === "ENROLL" ? `${code} is your Lucous verification code` : `${code} is your Lucous password reset code`;
  const html = emailLayout({
    preheader: `Your code is ${code}. It expires in 10 minutes.`,
    heading: "Your verification code",
    body: `<p style="margin:0 0 16px 0;">Use this code to ${intent}:</p>
      <div style="font-family:'SFMono-Regular',Consolas,monospace;font-size:34px;letter-spacing:10px;font-weight:700;background:#FFEDD5;color:#1C1917;border-radius:14px;padding:18px 0;text-align:center;">${esc(code)}</div>
      <p style="margin:16px 0 0 0;color:#57534E;">The code expires in 10 minutes. If you didn't request it, you can safely ignore this email.</p>`,
    footerNote: "Lucous will never ask you to share this code with anyone.",
  });
  const text = `Your Lucous code is ${code}. Use it to ${intent}. It expires in 10 minutes. If you didn't request it, ignore this email.`;
  return { subject, html, text };
}

export function passwordChangedEmail(name: string) {
  const loginUrl = env.LOGIN_URL;
  const html = emailLayout({
    preheader: "Your Lucous password was changed.",
    heading: "Password updated",
    body: `<p style="margin:0 0 12px 0;">Hi ${esc(name)},</p>
      <p style="margin:0;">Your Lucous password was just changed and all other sessions were signed out. If this wasn't you, reset your password immediately and contact support.</p>`,
    cta: { label: "Go to Lucous", url: loginUrl },
  });
  const text = `Hi ${name}, your Lucous password was just changed. If this wasn't you, reset your password at ${loginUrl}.`;
  return { subject: "Your Lucous password was changed", html, text };
}

function detailRows(rows: [string, string][]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;border:1px solid #E7E5E4;border-radius:14px;border-collapse:separate;">
    ${rows
      .map(
        ([k, v], i) =>
          `<tr><td style="padding:12px 16px;font-size:13px;color:#57534E;${i ? "border-top:1px solid #E7E5E4;" : ""}">${esc(k)}</td><td style="padding:12px 16px;font-size:14px;font-weight:600;text-align:right;${i ? "border-top:1px solid #E7E5E4;" : ""}">${esc(v)}</td></tr>`,
      )
      .join("")}
  </table>`;
}

type WelcomeInput = {
  name: string;
  email: string;
  /** Only present for accounts created by this purchase. */
  password: string | null;
  learnerId: string;
  courseTitle: string;
  /** False when an existing account got a fresh temporary password. */
  newAccount?: boolean;
};

export function welcomeEmail({ name, email, password, learnerId, courseTitle, newAccount = true }: WelcomeInput) {
  const loginUrl = env.LOGIN_URL;
  const forgotUrl = loginUrl.replace(/\/lms\/login$/, "/lms/forgot-password");
  const first = name.split(" ")[0] ?? name;
  const rows: [string, string][] = [
    ["Course", courseTitle],
    ["Login email", email],
    [password ? "Temporary password" : "Password", password ?? "The password you set for Lucous"],
    ["Learner ID", learnerId],
  ];
  const html = emailLayout({
    preheader: `You're enrolled in ${courseTitle}. Here's how to start.`,
    heading: password && newAccount ? `Welcome to Lucous, ${first}!` : `You're enrolled, ${first}!`,
    body: `<p style="margin:0 0 8px 0;">You now have access to <strong>${esc(courseTitle)}</strong>.</p>
      ${
        password && newAccount
          ? `<p style="margin:0;">We've created your Lucous account. Sign in with the details below — you'll be asked to choose your own password the first time.</p>`
          : password
          ? `<p style="margin:0;">The course has been added to your Lucous account. You hadn't chosen your own password yet, so here is a fresh temporary password. It replaces the one in your earlier email, and you'll be asked to choose your own when you sign in.</p>`
          : `<p style="margin:0;">The course has been added to your existing Lucous account. Sign in with the email below and the password you set. Forgot it? <a href="${forgotUrl}" style="color:#EA580C;font-weight:600;">Reset your password</a> in a minute.</p>`
      }
      ${detailRows(rows)}
      <p style="margin:0;color:#57534E;font-size:13px;">Share your Learner ID with a parent or guardian so they can follow your progress.</p>`,
    cta: { label: "Start learning", url: loginUrl },
    footerNote: password ? "For your security, please don't forward this email." : undefined,
  });
  const text = [
    `Hi ${first}, you're enrolled in ${courseTitle} on Lucous.`,
    `Login: ${loginUrl}`,
    `Email: ${email}`,
    password ? `Temporary password: ${password} (you'll be asked to change it)` : `Password: the one you set. Forgot it? Reset it at ${forgotUrl}`,
    `Learner ID: ${learnerId}`,
  ].join("\n");
  return { subject: `You're enrolled: ${courseTitle}`, html, text };
}

type ReceiptInput = {
  name: string;
  courseTitle: string;
  amountPaise: number;
  /** GST included in amountPaise (absent on older payments). */
  gstPaise?: number | null;
  invoiceNumber: string;
  orderId: string;
  paymentId: string;
  method: string;
  paidAt: Date;
};

const fmtPaise = (p: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(p / 100);

export function receiptEmail(r: ReceiptInput) {
  const amount = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(r.amountPaise / 100);
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(r.paidAt);
  const html = emailLayout({
    preheader: `Payment of ${amount} received for ${r.courseTitle}.`,
    heading: "Payment receipt",
    body: `<p style="margin:0;">Hi ${esc(r.name.split(" ")[0])}, thanks for your purchase. Here are your payment details.</p>
      ${detailRows([
        ["Invoice", r.invoiceNumber],
        ["Course", r.courseTitle],
        ...(r.gstPaise
          ? ([
              ["Course price", fmtPaise(r.amountPaise - r.gstPaise)],
              ["GST (18%)", fmtPaise(r.gstPaise)],
            ] as [string, string][])
          : []),
        ["Amount paid", amount],
        ["Payment method", r.method || "—"],
        ["Date", date],
        ["Order ID", r.orderId],
        ["Payment ID", r.paymentId],
      ])}
      <p style="margin:0;color:#57534E;font-size:13px;">You can download a printable invoice any time from My Account → Payments.</p>`,
    cta: { label: "Go to my courses", url: env.LOGIN_URL },
    footerNote: "Payments are securely processed by Razorpay.",
  });
  const text = `Payment receipt\nInvoice: ${r.invoiceNumber}\nCourse: ${r.courseTitle}\nAmount: ${amount}\nMethod: ${r.method}\nDate: ${date}\nOrder: ${r.orderId}\nPayment: ${r.paymentId}`;
  return { subject: `Receipt ${r.invoiceNumber} · ${r.courseTitle}`, html, text };
}

export function contactEmail(input: { name: string; email: string; phone?: string; message: string }) {
  const html = emailLayout({
    preheader: `New message from ${input.name}`,
    heading: "New contact message",
    body: `${detailRows([
      ["Name", input.name],
      ["Email", input.email],
      ["Phone", input.phone || "—"],
    ])}<p style="margin:0;white-space:pre-wrap;">${esc(input.message)}</p>`,
  });
  const text = `From: ${input.name} <${input.email}> ${input.phone ?? ""}\n\n${input.message}`;
  return { subject: `Contact form: ${input.name}`, html, text };
}

/** Sent when an admin creates an account or resets a password. */
export function credentialsEmail(input: { name: string; loginId: string; password: string; learnerId?: string | null; reason: "created" | "reset" }) {
  const loginUrl = env.LOGIN_URL;
  const first = input.name.split(" ")[0] ?? input.name;
  const html = emailLayout({
    preheader: input.reason === "created" ? "Your Lucous account is ready." : "Your Lucous password was reset.",
    heading: input.reason === "created" ? `Welcome to Lucous, ${first}!` : "Your password was reset",
    body: `<p style="margin:0;">${
      input.reason === "created"
        ? "An administrator created a Lucous account for you. Sign in with the details below — you'll choose your own password the first time."
        : "An administrator reset your password. Sign in with this temporary password and choose a new one."
    }</p>
      ${detailRows([
        ["Login", input.loginId],
        ["Temporary password", input.password],
        ...(input.learnerId ? ([["Learner ID", input.learnerId]] as [string, string][]) : []),
      ])}`,
    cta: { label: "Sign in", url: loginUrl },
    footerNote: "For your security, please don't forward this email.",
  });
  const text = `Login: ${input.loginId}\nTemporary password: ${input.password}\n${input.learnerId ? `Learner ID: ${input.learnerId}\n` : ""}Sign in at ${loginUrl}`;
  return { subject: input.reason === "created" ? "Your Lucous account" : "Your Lucous password was reset", html, text };
}
