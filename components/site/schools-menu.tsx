import Link from "next/link";
import { ArrowRight, BarChart3, CalendarCheck2, Gamepad2, Handshake, HeartHandshake, HelpCircle, School, Sparkles, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/misc";

const LINKS: { href: string; icon: LucideIcon; label: string; hint: string }[] = [
  { href: "/schools", icon: School, label: "School Program", hint: "How Lucous works in classrooms" },
  { href: "/schools#demo", icon: CalendarCheck2, label: "Book a free demo", hint: "A 30-minute walkthrough" },
  { href: "/schools#partner", icon: Handshake, label: "Partner with us", hint: "Schools, centres and NGOs" },
  { href: "/schools#faq", icon: HelpCircle, label: "FAQs", hint: "Devices, pricing and data" },
];

/** Dropdown panel content for the "Lucous for Schools" navbar tab. */
export function SchoolsMenu({ onNavigate }: { onNavigate: () => void }) {
  return (
    <Container className="grid gap-8 py-7 lg:grid-cols-[260px_1fr_1.15fr] lg:gap-10">
      <div className="flex flex-col">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">For schools</p>
        <ul className="mt-3 flex flex-col gap-1 border-t border-border pt-3">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} onClick={onNavigate} className="group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-primary-soft/60">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                  <l.icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{l.label}</span>
                  <span className="block text-xs text-muted">{l.hint}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Button asChild size="sm" className="mt-4 w-fit">
          <Link href="/schools#demo" onClick={onNavigate}>
            Get started today <ArrowRight />
          </Link>
        </Button>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">About the program</p>
        <div className="mt-3 flex flex-col gap-3 border-t border-border pt-4 text-sm leading-relaxed text-muted">
          <p>
            The Lucous School Program brings the way children love to learn, by watching, exploring and playing, into regular class time.
          </p>
          <p>
            Teachers get ready-to-teach chapters and instant assessment, students get games and simulations that build real understanding, and leaders
            and parents see progress topic by topic.
          </p>
          <Link href="/schools" onClick={onNavigate} className="inline-flex w-fit items-center gap-1 font-semibold text-primary hover:underline">
            Explore the program <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      </div>

      {/* Visual card */}
      <div aria-hidden className="relative isolate hidden overflow-hidden rounded-2xl bg-[#1C1917] p-6 text-white lg:block">
        <div className="absolute -right-16 -top-16 -z-10 size-56 rounded-full bg-[#EA580C] opacity-50 blur-3xl" />
        <div className="absolute -bottom-20 -left-10 -z-10 size-56 rounded-full bg-[#16A34A] opacity-40 blur-3xl" />
        <div className="absolute inset-0 -z-10 opacity-[0.07] [background-image:radial-gradient(rgb(255_255_255)_1px,transparent_1px)] [background-size:18px_18px]" />
        <School className="absolute -bottom-6 -right-4 size-40 text-white/10" strokeWidth={1.25} />
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FDBA74]">Lucous for Schools</p>
        <p className="mt-2 max-w-[18rem] text-xl font-bold leading-snug">Let&rsquo;s build future-ready learners together.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {(
            [
              [Gamepad2, "Games in class"],
              [BarChart3, "Teacher dashboards"],
              [HeartHandshake, "Parent reports"],
              [Sparkles, "Teacher onboarding"],
            ] as const
          ).map(([Icon, t]) => (
            <span key={t} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium ring-1 ring-white/15 backdrop-blur">
              <Icon className="size-3.5 text-[#FDBA74]" /> {t}
            </span>
          ))}
        </div>
      </div>
    </Container>
  );
}
