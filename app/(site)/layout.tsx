import { Footer } from "@/components/site/footer";
import { Navbar } from "@/components/site/navbar";
import { connectDB } from "@/lib/db";
import { getSettings } from "@/models";

// Public pages read courses and site settings from MongoDB on each request.
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  await connectDB();
  const settings = await getSettings();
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
