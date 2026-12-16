import { audit } from "@/lib/audit";
import { generateInitialPassword, hashPassword } from "@/lib/auth/password";
import { sendEmail } from "@/lib/email/mailer";
import { receiptEmail, welcomeEmail } from "@/lib/email/templates";
import { generateInvoiceNumber } from "@/lib/invoice";
import { generateLearnerId } from "@/lib/learner-id";
import { Course, Enrollment, Payment, User } from "@/models";

export type FulfillSource = "verify" | "webhook" | "reconcile" | "sync";

export type FulfillResult =
  | { status: "fulfilled"; userCreated: boolean }
  | { status: "already_fulfilled" | "in_progress" | "not_found" | "refunded" };

type FulfillOptions = {
  signature?: string;
  method?: string;
  source: FulfillSource;
};

/** A claim older than this is considered abandoned (crashed worker) and can be retaken. */
const LOCK_MS = 2 * 60 * 1000;

const isDuplicateKey = (err: unknown) => (err as { code?: number })?.code === 11000;

/**
 * Turns a paid Razorpay order into an enrolment. Safe to call any number of
 * times from /verify, the webhook, the reconcile cron and admin sync:
 *
 *  1. An atomic findOneAndUpdate claims the payment (flipping it to `paid`);
 *     concurrent callers get `in_progress`, later callers `already_fulfilled`.
 *  2. Account + enrolment writes are individually idempotent (upserts, unique indexes).
 *  3. `fulfilledAt` is set last; emails are sent only after that commit and
 *     their failures are logged, never propagated.
 */
export async function fulfillEnrollment(orderId: string, paymentId: string, opts: FulfillOptions): Promise<FulfillResult> {
  const now = new Date();
  const existing = await Payment.findOne({ razorpayOrderId: orderId }).select("fulfilledAt status paidAt").lean();
  if (!existing) return { status: "not_found" };
  if (existing.fulfilledAt) return { status: "already_fulfilled" };
  if (existing.status === "refunded") return { status: "refunded" };

  const payment = await Payment.findOneAndUpdate(
    {
      _id: existing._id,
      fulfilledAt: { $exists: false },
      status: { $ne: "refunded" },
      $or: [
        { fulfillmentLockedAt: { $exists: false } },
        { fulfillmentLockedAt: null },
        { fulfillmentLockedAt: { $lt: new Date(now.getTime() - LOCK_MS) } },
      ],
    },
    {
      $set: {
        status: "paid",
        fulfillmentLockedAt: now,
        razorpayPaymentId: paymentId,
        paidAt: existing.paidAt ?? now,
        ...(opts.signature ? { signature: opts.signature } : {}),
        ...(opts.method ? { method: opts.method } : {}),
      },
      $unset: { failureReason: 1 },
    },
    { new: true },
  );
  if (!payment) {
    const latest = await Payment.findById(existing._id).select("fulfilledAt").lean();
    return { status: latest?.fulfilledAt ? "already_fulfilled" : "in_progress" };
  }

  let plainPassword: string | null = null;
  let userCreated = false;
  /** True when the email should read as a brand-new account (created now, or creation crashed before emailing). */
  let newAccount = false;
  let learnerId = "";
  let courseTitle = "";

  try {
    const course = await Course.findById(payment.course).select("title").lean();
    if (!course) throw new Error(`Course ${String(payment.course)} not found for order ${orderId}`);
    courseTitle = course.title;

    // ── Account ────────────────────────────────────────────────────────
    let user = await User.findOne({ email: payment.email });
    if (!user) {
      plainPassword = generateInitialPassword(payment.name);
      try {
        user = await User.create({
          role: "STUDENT",
          name: payment.name,
          email: payment.email,
          phone: payment.phone,
          passwordHash: await hashPassword(plainPassword),
          learnerId: await generateLearnerId(),
          mustChangePassword: true,
        });
        userCreated = true;
        newAccount = true;
        await Payment.updateOne({ _id: payment._id }, { $set: { createdUser: user._id } });
      } catch (err) {
        // Another purchase created this email in parallel: just enrol that account.
        if (!isDuplicateKey(err)) throw err;
        plainPassword = null;
        user = await User.findOne({ email: payment.email });
        if (!user) throw err;
      }
    } else if (
      payment.createdUser?.equals(user._id) &&
      !payment.welcomeEmailSentAt &&
      !user.lastLoginAt
    ) {
      // A previous attempt created this account but crashed before emailing the
      // credentials. Issue a fresh temporary password so the learner isn't locked out.
      newAccount = true;
      plainPassword = generateInitialPassword(user.name);
      user.passwordHash = await hashPassword(plainPassword);
      user.mustChangePassword = true;
      user.sessionVersion = (user.sessionVersion ?? 0) + 1;
      await user.save();
    } else if (user.role === "STUDENT" && user.mustChangePassword) {
      // Returning learner who never replaced their temporary password: we can't
      // read the old one (only its hash is stored), so issue a fresh temporary
      // password and include it in this enrolment email. It replaces the old one.
      plainPassword = generateInitialPassword(user.name);
      user.passwordHash = await hashPassword(plainPassword);
      await user.save();
    }

    if (user.role === "STUDENT" && !user.learnerId) {
      user.learnerId = await generateLearnerId();
      await user.save();
    }
    learnerId = user.learnerId ?? "";

    // ── Enrolment (unique user + course) ───────────────────────────────
    let inserted = false;
    try {
      const res = await Enrollment.findOneAndUpdate(
        { user: user._id, course: payment.course },
        { $set: { status: "ACTIVE", source: "PURCHASE", payment: payment._id } },
        { upsert: true, new: true, setDefaultsOnInsert: true, includeResultMetadata: true },
      );
      inserted = !res.lastErrorObject?.updatedExisting;
    } catch (err) {
      if (!isDuplicateKey(err)) throw err;
      await Enrollment.updateOne(
        { user: user._id, course: payment.course },
        { $set: { status: "ACTIVE", source: "PURCHASE", payment: payment._id } },
      );
    }
    if (inserted) await Course.updateOne({ _id: payment.course }, { $inc: { enrollmentCount: 1 } });

    // ── Commit: mark fulfilled and release the claim ───────────────────
    const invoiceNumber = payment.invoiceNumber ?? (await generateInvoiceNumber(payment.paidAt ?? now));
    await Payment.updateOne(
      { _id: payment._id },
      { $set: { fulfilledAt: new Date(), user: user._id, invoiceNumber }, $unset: { fulfillmentLockedAt: 1 } },
    );
    payment.invoiceNumber = invoiceNumber;
  } catch (err) {
    await Payment.updateOne({ _id: payment._id }, { $unset: { fulfillmentLockedAt: 1 } });
    await audit({
      action: "payment.fulfillment_failed",
      entityType: "Payment",
      entityId: payment._id,
      meta: { orderId, paymentId, source: opts.source, error: String((err as Error)?.message ?? err) },
    });
    throw err;
  }

  await audit({
    action: "payment.fulfilled",
    entityType: "Payment",
    entityId: payment._id,
    meta: { orderId, paymentId, source: opts.source, userCreated, email: payment.email },
  });

  // ── Emails (after commit; failures are logged, never thrown) ─────────
  const welcomeSent = await sendEmail({
    to: payment.email,
    ...welcomeEmail({ name: payment.name, email: payment.email, password: plainPassword, learnerId, courseTitle, newAccount }),
  });
  const receiptSent = await sendEmail({
    to: payment.email,
    ...receiptEmail({
      name: payment.name,
      courseTitle,
      amountPaise: payment.amount,
      gstPaise: payment.gstAmount ?? null,
      invoiceNumber: payment.invoiceNumber!,
      orderId,
      paymentId,
      method: payment.method ?? opts.method ?? "",
      paidAt: payment.paidAt ?? now,
    }),
  });
  await Payment.updateOne(
    { _id: payment._id },
    {
      $set: {
        ...(welcomeSent ? { welcomeEmailSentAt: new Date() } : {}),
        ...(receiptSent ? { receiptEmailSentAt: new Date() } : {}),
      },
    },
  );
  if (!welcomeSent || !receiptSent) {
    await audit({
      action: "payment.email_failed",
      entityType: "Payment",
      entityId: payment._id,
      meta: { welcomeSent, receiptSent },
    });
  }

  return { status: "fulfilled", userCreated };
}
