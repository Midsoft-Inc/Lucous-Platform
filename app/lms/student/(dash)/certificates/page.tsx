import type { Metadata } from "next";
import Link from "next/link";
import { Award, BadgeCheck, Download, ExternalLink, ShieldCheck } from "lucide-react";
import { CopyLinkButton } from "@/components/certificates/copy-link-button";
import { PageHeader } from "@/components/dashboard/page-header";
import { LogoImage } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { connectDB } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { Certificate } from "@/models";
import { certificateToView, syncCertificates } from "@/services/certificates";

export const metadata: Metadata = { title: "My certificates" };

export default async function CertificatesPage() {
  const user = await requirePageUser(["STUDENT"]);
  await connectDB();
  // Picks up final tests passed before certificates existed.
  await syncCertificates(user.id).catch(() => undefined);
  const certs = (await Certificate.find({ user: user.id }).sort({ issuedAt: -1 }).lean()).map(certificateToView);

  return (
    <>
      <PageHeader title="My certificates" description="Pass a course's final test to earn its certificate of completion. Every certificate has a unique number anyone can verify." />
      {certs.length === 0 ? (
        <EmptyState
          icon={<Award />}
          title="No certificates yet"
          description="Finish a course and pass its final test to earn your first certificate of completion."
          action={
            <Button asChild size="sm">
              <Link href="/lms/student/courses">Go to my courses</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {certs.map((c) => (
            <article key={c.number} className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
              {/* Miniature of the printed certificate */}
              <div className="relative bg-[#FFFDF6] p-3">
                <div className="relative overflow-hidden rounded-lg border-2 border-[#027F6D] p-1">
                  <div className="relative flex flex-col items-center rounded border border-[#B8892B] px-4 py-5 text-center text-[#1C1917]">
                    <span aria-hidden className="absolute -left-6 -top-6 size-16 rotate-45 bg-[#027F6D]" />
                    <span aria-hidden className="absolute -bottom-6 -right-6 size-16 rotate-45 bg-[#B8892B]" />
                    <LogoImage className="h-6 sm:h-6" />
                    <p className="mt-2 text-lg font-bold tracking-[0.3em] text-[#027F6D]">CERTIFICATE</p>
                    <p className="text-[9px] font-semibold tracking-[0.35em] text-[#B8892B]">OF COMPLETION</p>
                    <p className="mt-3 text-[11px] text-[#57534E]">This is proudly presented to</p>
                    <p className="mt-0.5 text-xl font-bold">{c.studentName}</p>
                    <span className="mt-1 h-px w-40 bg-[#B8892B]" />
                    <p className="mt-2 text-[11px] text-[#57534E]">for successfully completing</p>
                    <p className="text-sm font-bold text-[#027F6D]">{c.courseTitle}</p>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">{c.courseTitle}</p>
                    <p className="text-xs text-muted">
                      Issued {formatDate(c.issuedAt, { day: "numeric", month: "long", year: "numeric" })} · Final test {c.percent}%
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success">
                    <BadgeCheck className="size-3.5" /> Verified
                  </span>
                </div>
                <p className="flex items-center gap-1.5 rounded-lg bg-surface-2 px-3 py-2 font-mono text-xs">
                  <ShieldCheck className="size-3.5 text-muted" /> {c.number}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <a href={`/api/certificates/${c.number}/pdf`} download>
                      <Download /> Download PDF
                    </a>
                  </Button>
                  <Button asChild variant="secondary" size="sm">
                    <a href={`/api/certificates/${c.number}/pdf?inline=1`} target="_blank" rel="noopener">
                      <ExternalLink /> View
                    </a>
                  </Button>
                  <CopyLinkButton path={`/verify/${c.number}`} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
