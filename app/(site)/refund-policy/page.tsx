import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { DEFAULT_REFUND } from "@/lib/legal-defaults";
import { getPublicSettings } from "@/lib/queries/public";

export const metadata: Metadata = { title: "Cancellation & Refund Policy" };

export default async function RefundPolicyPage() {
  const settings = await getPublicSettings();
  return <LegalPage title="Cancellation & Refund Policy" updatedAt={settings?.updatedAt} text={settings?.refundText || DEFAULT_REFUND} />;
}
