import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LogoMark } from "@/components/brand/logo";
import { requirePageUser } from "@/lib/auth/session";
import { formatPaise } from "@/lib/utils";
import { isObjectId } from "@/lib/validators";
import { Course, getSettings, Payment } from "@/models";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Invoice", robots: { index: false } };

const fmt = (d: Date) => new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" }).format(d);

export default async function InvoicePage({ params }: { params: Promise<{ paymentId: string }> }) {
  const user = await requirePageUser(["STUDENT"]);
  const { paymentId } = await params;
  if (!isObjectId(paymentId)) notFound();

  const payment = await Payment.findOne({
    _id: paymentId,
    status: { $in: ["paid", "refunded"] },
    invoiceNumber: { $exists: true },
    $or: [{ user: user.id }, ...(user.email ? [{ email: user.email }] : [])],
  }).lean();
  if (!payment) notFound();
  const [course, settings] = await Promise.all([Course.findById(payment.course).select("title").lean(), getSettings()]);
  const paidAt = payment.paidAt ?? payment.createdAt;

  return (
    <main id="main" className="min-h-dvh bg-surface-2 px-4 py-10 print:bg-white print:p-0">
      <div className="mx-auto mb-6 flex max-w-3xl justify-end print:hidden">
        <PrintButton />
      </div>
      <article className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl border border-border bg-white p-8 text-[#171329] shadow-lift sm:p-12 print:rounded-none print:border-0 print:shadow-none">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-brand" aria-hidden />
        <header className="flex flex-col justify-between gap-6 sm:flex-row">
          <div>
            <div className="flex items-center gap-2">
              <LogoMark />
              <span className="font-serif text-3xl tracking-tight">Lucous</span>
            </div>
            <p className="mt-3 text-sm text-[#686380]">{settings?.address}</p>
            <p className="text-sm text-[#686380]">{settings?.contactEmail}</p>
          </div>
          <div className="sm:text-right">
            <h1 className="font-serif text-4xl tracking-tight">Invoice</h1>
            <p className="mt-2 font-mono text-sm">{payment.invoiceNumber}</p>
            <p className="text-sm text-[#686380]">{fmt(paidAt)}</p>
          </div>
        </header>

        <section className="mt-10 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#686380]">Billed to</p>
            <p className="mt-2 font-medium">{payment.name}</p>
            <p className="text-sm text-[#686380]">{payment.email}</p>
            <p className="text-sm text-[#686380]">{payment.phone}</p>
            {user.learnerId && <p className="mt-1 font-mono text-xs text-[#686380]">Learner ID {user.learnerId}</p>}
          </div>
          <div className="sm:text-right">
            <p className="text-xs uppercase tracking-widest text-[#686380]">Status</p>
            <p className={payment.status === "paid" ? "mt-2 font-medium text-[#16A34A]" : "mt-2 font-medium text-[#686380]"}>
              {payment.status === "paid" ? "PAID" : "REFUNDED"}
            </p>
            {payment.method && <p className="text-sm capitalize text-[#686380]">via {payment.method}</p>}
          </div>
        </section>

        <table className="mt-10 w-full text-sm">
          <thead>
            <tr className="border-b border-[#E9E5F6] text-left text-xs uppercase tracking-wider text-[#686380]">
              <th className="pb-3 font-medium">Description</th>
              <th className="pb-3 text-right font-medium">Qty</th>
              <th className="pb-3 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-[#E9E5F6]">
              <td className="py-4">
                <p className="font-medium">{course?.title ?? "Course"}</p>
                <p className="text-xs text-[#686380]">Online course access</p>
              </td>
              <td className="py-4 text-right">1</td>
              <td className="py-4 text-right tabular-nums">{formatPaise(payment.amount)}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2} className="pt-4 text-right font-medium">
                Total paid ({payment.currency})
              </td>
              <td className="pt-4 text-right font-serif text-2xl tabular-nums">{formatPaise(payment.amount)}</td>
            </tr>
            {payment.status === "refunded" && payment.refundAmount != null && (
              <tr>
                <td colSpan={2} className="pt-2 text-right text-[#686380]">
                  Refunded{payment.refundedAt ? ` on ${fmt(payment.refundedAt)}` : ""}
                </td>
                <td className="pt-2 text-right tabular-nums text-[#686380]">−{formatPaise(payment.refundAmount)}</td>
              </tr>
            )}
          </tfoot>
        </table>

        <footer className="mt-12 border-t border-[#E9E5F6] pt-6 text-xs leading-relaxed text-[#686380]">
          <p>
            Order ID <span className="font-mono">{payment.razorpayOrderId}</span>
            {payment.razorpayPaymentId && (
              <>
                {" "}· Payment ID <span className="font-mono">{payment.razorpayPaymentId}</span>
              </>
            )}
          </p>
          <p className="mt-1">Payment processed securely by Razorpay. This is a computer-generated invoice and does not require a signature.</p>
        </footer>
      </article>
    </main>
  );
}
