import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { PageHeader } from "@/components/dashboard/page-header";
import { requirePageUser } from "@/lib/auth/session";
import { getSettings } from "@/models";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  await requirePageUser(["ADMIN"]);
  const s = await getSettings();
  return (
    <>
      <PageHeader title="Site settings" description="Contact details, legal text and learning rules." />
      <SettingsForm
        initial={{
          contactEmail: s?.contactEmail ?? "",
          contactPhone: s?.contactPhone ?? "",
          address: s?.address ?? "",
          termsText: s?.termsText ?? "",
          privacyText: s?.privacyText ?? "",
          refundText: s?.refundText ?? "",
          weakTopicThreshold: s?.weakTopicThreshold ?? 60,
          socials: { instagram: s?.socials?.instagram ?? "", youtube: s?.socials?.youtube ?? "", linkedin: s?.socials?.linkedin ?? "" },
        }}
      />
    </>
  );
}
