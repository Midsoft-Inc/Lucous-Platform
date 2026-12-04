import { Footer } from "@/components/site/footer";
import { Navbar } from "@/components/site/navbar";
import { getPublicSettings } from "@/lib/queries/public";

// Rendered per request, but courses and settings come from the data cache
// (lib/queries/public.ts), so a page view normally skips MongoDB entirely.
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getPublicSettings();
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer
        contactEmail={settings?.contactEmail ?? "hello@lucous.in"}
        contactPhone={settings?.contactPhone ?? ""}
        address={settings?.address ?? ""}
      />
    </div>
  );
}
