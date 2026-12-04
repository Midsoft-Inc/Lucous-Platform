import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { DEFAULT_TERMS } from "@/lib/legal-defaults";
import { getPublicSettings } from "@/lib/queries/public";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default async function TermsPage() {
  const settings = await getPublicSettings();
  return <LegalPage title="Terms & Conditions" updatedAt={settings?.updatedAt} text={settings?.termsText || DEFAULT_TERMS} />;
}
