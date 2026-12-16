import { z } from "zod";
import { ApiError, Errors, getClientIp, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { env } from "@/lib/env";
import { assertVerificationToken } from "@/lib/otp";
import { gstBreakdownPaise } from "@/lib/pricing";
import { makeReceipt, razorpay, razorpayErrorMessage, toPaise } from "@/lib/razorpay";
import { rateLimit } from "@/lib/rate-limit";
import { emailSchema, indianPhoneSchema, objectIdSchema, personNameSchema } from "@/lib/validators";
import { Course, Enrollment, Payment, User, effectivePrice } from "@/models";

const Schema = z.object({
  courseId: objectIdSchema,
  name: personNameSchema,
  email: emailSchema,
  phone: indianPhoneSchema,
  otpVerificationToken: z.string().min(20, "Please verify your email first").max(200),
  acceptedTerms: z.literal(true, { errorMap: () => ({ message: "Please accept the Terms & Conditions" }) }),
});

/** An unpaid order for the same buyer + course + amount is reused for this long. */
const REUSE_WINDOW_MS = 30 * 60 * 1000;

export const POST = route(async (req) => {
  const ip = getClientIp(req);
  await rateLimit({ key: `pay:create:ip:${ip}`, limit: 20, windowSec: 10 * 60 });
  const body = await parseBody(req, Schema);
  await rateLimit({ key: `pay:create:email:${body.email}`, limit: 10, windowSec: 10 * 60 });

  // 1. Email must have been verified by OTP (token is not consumed so checkout can be retried).
  await assertVerificationToken(body.email, "ENROLL", body.otpVerificationToken);

  // 2. Price always comes from the database.
  const course = await Course.findOne({ _id: body.courseId, status: "PUBLISHED" })
    .select("title price discountPrice")
    .lean();
  if (!course) throw Errors.notFound("This course is not available");
  // Learners pay the course price plus 18% GST.
  const tax = gstBreakdownPaise(toPaise(effectivePrice(course)));
  const amount = tax.total;
  if (amount < 100) throw Errors.badRequest("This course can't be purchased online. Please contact us.");

  // 3. Reject duplicate purchases and staff emails.
  const existingUser = await User.findOne({ email: body.email }).select("_id role").lean();
  if (existingUser) {
    if (existingUser.role !== "STUDENT") {
      throw new ApiError(409, "This email belongs to a staff account. Please use a different email.", "EMAIL_IN_USE");
    }
    const enrolled = await Enrollment.exists({ user: existingUser._id, course: course._id, status: "ACTIVE" });
    if (enrolled) {
      throw new ApiError(409, "You're already enrolled in this course. Sign in to continue learning.", "ALREADY_ENROLLED");
    }
  }

  // 4. Reuse a recent unpaid order (retries after a failed/cancelled attempt).
  const reusable = await Payment.findOne({
    email: body.email,
    course: course._id,
    amount,
    status: { $in: ["created", "failed"] },
    createdAt: { $gt: new Date(Date.now() - REUSE_WINDOW_MS) },
  }).sort({ createdAt: -1 });

  let orderId: string;
  if (reusable) {
    reusable.name = body.name;
    reusable.phone = body.phone;
    reusable.status = "created";
    reusable.baseAmount = tax.base;
    reusable.gstAmount = tax.gst;
    reusable.failureReason = undefined;
    await reusable.save();
    orderId = reusable.razorpayOrderId;
    await audit({ action: "payment.order_reused", entityType: "Payment", entityId: reusable._id, ip, meta: { orderId } });
  } else {
    const receipt = makeReceipt();
    let order: { id: string };
    try {
      order = await razorpay().orders.create({
        amount,
        currency: "INR",
        receipt,
        notes: { courseId: String(course._id), email: body.email, name: body.name, phone: body.phone },
      });
    } catch (err) {
      await audit({ action: "payment.order_failed", ip, meta: { error: razorpayErrorMessage(err), courseId: body.courseId } });
      throw new ApiError(502, "We couldn't start the payment. Please try again in a moment.", "RAZORPAY_ERROR");
    }
    const payment = await Payment.create({
      razorpayOrderId: order.id,
      amount,
      baseAmount: tax.base,
      gstAmount: tax.gst,
      currency: "INR",
      status: "created",
      receipt,
      course: course._id,
      user: existingUser?._id,
      name: body.name,
      email: body.email,
      phone: body.phone,
    });
    orderId = order.id;
    await audit({
      action: "payment.order_created",
      entityType: "Payment",
      entityId: payment._id,
      ip,
      meta: { orderId, amount, courseId: body.courseId, email: body.email },
    });
  }

  return ok({
    orderId,
    amount,
    currency: "INR",
    keyId: env.RAZORPAY_KEY_ID,
    courseTitle: course.title,
    prefill: { name: body.name, email: body.email, contact: body.phone },
  });
});
