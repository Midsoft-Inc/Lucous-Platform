import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PurchaseSuccess } from "@/components/enroll/purchase-success";
import { Course, Payment } from "@/models";

export const metadata: Metadata = { title: "Purchase successful", robots: { index: false } };

type SearchParams = Promise<{ order?: string }>;

function maskEmail(email: string) {
  const [user = "", domain = ""] = email.split("@");
  const visible = user.slice(0, Math.min(2, user.length));
  return `${visible}${"•".repeat(Math.max(1, user.length - visible.length))}@${domain}`;
}

export default async function EnrollSuccessPage({ searchParams }: { searchParams: SearchParams }) {
  const { order } = await searchParams;
  if (!order || !/^order_[A-Za-z0-9]+$/.test(order)) notFound();

  const payment = await Payment.findOne({ razorpayOrderId: order })
    .select("status course email createdUser fulfilledAt")
    .lean();
  if (!payment || payment.status !== "paid") notFound();
  const course = await Course.findById(payment.course).select("title").lean();

  return (
    <PurchaseSuccess
      courseTitle={course?.title ?? "your course"}
      maskedEmail={maskEmail(payment.email)}
      newAccount={Boolean(payment.createdUser)}
      fulfilled={Boolean(payment.fulfilledAt)}
    />
  );
}
