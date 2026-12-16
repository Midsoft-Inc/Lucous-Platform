import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Download, SearchX } from "lucide-react";
import { LogoImage } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/misc";
import { connectDB } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { Certificate } from "@/models";
import { certificateToView } from "@/services/certificates";

type Props = { params: Promise<{ number: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { number } = await params;
  return { title: `Verify certificate ${decodeURIComponent(number).toUpperCase()}`, robots: { index: false } };
}

/** Public check that a Lucous certificate is genuine. */
export default async function VerifyCertificatePage({ params }: Props) {
  const number = decodeURIComponent((await params).number).toUpperCase();
  await connectDB();
  const doc = /^LC-\d{4}-[2-9A-Z]{8}$/.test(number) ? await Certificate.findOne({ number }).lean() : null;
  const c = doc ? certificateToView(doc) : null;

  return (
    <Container className="flex min-h-[70vh] items-center justify-center py-16">
      <div className="w-full max-w-xl overflow-hidden rounded-3xl border border-border bg-surface shadow-lift">
        <div className={c ? "bg-[#027F6D] px-6 py-8 text-center text-white" : "bg-surface-2 px-6 py-8 text-center"}>
          {c ? <BadgeCheck className="mx-auto size-14" /> : <SearchX className="mx-auto size-14 text-muted" />}
          <h1 className={c ? "mt-3 text-2xl font-bold text-white" : "mt-3 text-2xl font-bold"}>{c ? "Certificate verified" : "Certificate not found"}</h1>
          <p className={c ? "mt-1 text-sm text-white/80" : "mt-1 text-sm text-muted"}>{c ? "This is a genuine Lucous certificate of completion." : `We couldn't find a certificate numbered ${number}. Check the number and try again.`}</p>
        </div>
        {c && (
          <div className="p-6">
            <LogoImage className="mx-auto h-8 sm:h-8" />
            <dl className="mt-6 grid gap-3 text-sm">
              {[
                ["Awarded to", c.studentName],
                ["Course", c.courseTitle],
                ["Final test score", `${c.percent}%`],
                ["Date of issue", formatDate(c.issuedAt, { day: "numeric", month: "long", year: "numeric" })],
                ["Certificate number", c.number],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-wrap justify-between gap-2 border-b border-border pb-3 last:border-0">
                  <dt className="text-muted">{k}</dt>
                  <dd className={k === "Certificate number" ? "font-mono font-semibold" : "font-semibold"}>{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button asChild>
                <a href={`/api/certificates/${c.number}/pdf?inline=1`} target="_blank" rel="noopener">
                  <Download /> View certificate
                </a>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/courses">Explore Lucous courses</Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </Container>
  );
}
