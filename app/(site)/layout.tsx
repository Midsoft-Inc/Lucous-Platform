import { Footer } from "@/components/site/footer";
import { Navbar } from "@/components/site/navbar";
import { getCoursesByGrade, getPublicSettings } from "@/lib/queries/public";

// Public pages are served from the CDN and rebuilt in the background at most
// every 5 minutes; teacher/admin edits revalidate the data tags immediately
// (lib/api.ts). Pages that read the URL (search, filters) stay dynamic.
export const revalidate = 300;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, grades] = await Promise.all([getPublicSettings(), getCoursesByGrade()]);
  return (
    <div className="site-theme flex min-h-dvh flex-col bg-bg text-text">
      <Navbar grades={grades} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer contactEmail={settings?.contactEmail ?? "hello@lucous.in"} contactPhone={settings?.contactPhone ?? ""} address={settings?.address ?? ""} />
    </div>
  );
}
