import type { NextRequest } from "next/server";
import { Errors, route } from "@/lib/api";
import { renderCertificate } from "@/lib/pdf/certificate";
import { pdfResponse } from "@/lib/pdf/kit";
import { Certificate } from "@/models";
import { certificateToView } from "@/services/certificates";

export const runtime = "nodejs";

/**
 * The certificate PDF. Public by certificate number (numbers are random and
 * unguessable), so learners can share it and anyone can verify it.
 */
export const GET = route<{ number: string }>(async (req: NextRequest, { params }) => {
  const number = decodeURIComponent(params.number).toUpperCase();
  if (!/^LC-\d{4}-[2-9A-Z]{8}$/.test(number)) throw Errors.notFound("Certificate not found");
  const cert = await Certificate.findOne({ number }).lean();
  if (!cert) throw Errors.notFound("Certificate not found");
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? req.nextUrl.origin).replace(/\/$/, "");
  const bytes = await renderCertificate(certificateToView(cert), `${appUrl.replace(/^https?:\/\//, "")}/verify/${number}`);
  return pdfResponse(bytes, `Lucous Certificate ${number}.pdf`, req.nextUrl.searchParams.get("inline") === "1");
});
