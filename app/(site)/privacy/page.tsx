import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { DEFAULT_PRIVACY } from "@/lib/legal-defaults";
import { getPublicSettings } from "@/lib/queries/public";

export const metadata: Metadata = { title: "Privacy Policy" };

export default async function PrivacyPage() {
  const settings = await getPublicSettings();
  return <LegalPage title="Privacy Policy" updatedAt={settings?.updatedAt} text={settings?.privacyText || DEFAULT_PRIVACY} />;
}
