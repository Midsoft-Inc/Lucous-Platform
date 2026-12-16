import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/ui/misc";

type FooterProps = { contactEmail: string; contactPhone: string; address: string };

const COLUMNS = [
  {
    title: "Learn",
    links: [
      { href: "/courses", label: "Gamified courses" },
      { href: "/#play-zone", label: "Play Zone" },
      { href: "/lms/login", label: "Student login" },
      { href: "/lms/login", label: "Parent login" },
      { href: "/lms/login", label: "Teacher login" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/schools", label: "Lucous for Schools" },
      { href: "/schools#demo", label: "Book a school demo" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms & Conditions" },
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/refund-policy", label: "Cancellation & Refund" },
    ],
  },
];

export function Footer({ contactEmail, contactPhone, address }: FooterProps) {
  return (
    <footer className="mt-20 border-t border-border bg-surface">
      <div>
        <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_repeat(3,1fr)] lg:gap-12">
          <div className="flex flex-col gap-4 sm:col-span-2 lg:col-span-1">
            <Logo />
            <p lang="hi" className="font-hindi text-lg font-bold leading-tight text-primary">
              खेलेगा इंडिया, तो सीखेगा इंडिया
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-muted">
              India&rsquo;s gamified learning platform. Videos, simulations, games and progress you can see, made in India.
            </p>
            <ul className="mt-1 flex flex-col gap-2.5 text-sm text-muted">
              <li className="flex items-center gap-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Mail className="size-3.5" aria-hidden />
                </span>
                <a href={`mailto:${contactEmail}`} className="hover:text-text">
                  {contactEmail}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <Phone className="size-3.5" aria-hidden />
                </span>
                <a href={`tel:${contactPhone.replace(/\s/g, "")}`} className="hover:text-text">
                  {contactPhone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <MapPin className="size-3.5" aria-hidden />
                </span>
                {address}
              </li>
            </ul>
          </div>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-text">{col.title}</h2>
              <ul className="mt-4 flex flex-col gap-2.5">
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
        <Container className="flex flex-col gap-2 border-t border-border py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Lucous. All rights reserved. Made in India.</p>
          <p className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-4 text-success" aria-hidden /> Payments secured by Razorpay
          </p>
        </Container>
      </div>
    </footer>
  );
}
