import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { DEFAULT_TERMS } from "@/lib/legal-defaults";
import { getSettings } from "@/models";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default async function TermsPage() {
  const settings = await getSettings();
  return <LegalPage title="Terms & Conditions" updatedAt={settings?.updatedAt} text={settings?.termsText || DEFAULT_TERMS} />;
}
