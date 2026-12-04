import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/ui/misc";

type FooterProps = { contactEmail: string; contactPhone: string; address: string };

const COLUMNS = [
  {
    title: "Learn",
    links: [
      { href: "/courses", label: "All courses" },
      { href: "/lms/login", label: "Student login" },
      { href: "/lms/login", label: "Parent login" },
      { href: "/lms/login", label: "Teacher login" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms & Conditions" },
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/refund-policy", label: "Refund Policy" },
    ],
  },
];

export function Footer({ contactEmail, contactPhone, address }: FooterProps) {
  return (
    <footer className="mt-24">
      <div className="border-t border-border bg-surface/60">
        <Container className="grid gap-12 py-16 md:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div className="flex flex-col gap-5">
            <Logo />
            <p lang="hi" className="font-hindi text-xl font-bold leading-tight text-primary">
              खेलेगा इंडिया, तो सीखेगा इंडिया
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-muted">
              India&rsquo;s gamified learning platform. Videos, simulations, games and progress you can see, made in India.
            </p>
            <ul className="flex flex-col gap-3 text-sm text-muted">
              <li className="flex items-center gap-3">
                <span className="flex size-8 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Mail className="size-4" aria-hidden />
                </span>
                <a href={`mailto:${contactEmail}`} className="hover:text-text">
                  {contactEmail}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex size-8 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Phone className="size-4" aria-hidden />
                </span>
                <a href={`tel:${contactPhone.replace(/\s/g, "")}`} className="hover:text-text">
                  {contactPhone}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <span className="flex size-8 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <MapPin className="size-4" aria-hidden />
                </span>
                {address}
              </li>
            </ul>
          </div>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-sm font-bold uppercase tracking-widest text-text">{col.title}</h2>
              <ul className="mt-5 flex flex-col gap-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className="text-sm text-muted transition-colors hover:text-primary">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </Container>
        <Container className="flex flex-col gap-3 border-t border-border py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Lucous. All rights reserved. Made with 💜 in India.</p>
          <p className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-4 text-success" aria-hidden /> Payments secured by Razorpay
          </p>
        </Container>
      </div>
    </footer>
  );
}
