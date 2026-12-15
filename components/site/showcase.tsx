import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ClipboardCheck,
  Flame,
  Gamepad2,
  Home,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/misc";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/motion";

type Feature = { icon: LucideIcon; title: string; body: string };

type ShowcaseProps = {
  eyebrow: string;
  tone?: "orange" | "green";
  title: ReactNode;
  description: string;
  features: Feature[];
  cta: { href: string; label: string };
  note?: string;
  mockup: ReactNode;
  /** Put the mockup on the left. */
  reverse?: boolean;
  className?: string;
};

/** Alternating product section: copy + 4 features + CTA on one side, a live-looking mockup on the other. */
export function Showcase({ eyebrow, tone = "orange", title, description, features, cta, note, mockup, reverse, className }: ShowcaseProps) {
  const green = tone === "green";
  return (
    <section className={cn("section overflow-hidden", className)}>
      <Container className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className={cn("flex flex-col", reverse && "lg:order-2")}>
          <Reveal>
            <span
              className={cn(
                "inline-flex w-fit items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em]",
                green ? "border-success/25 bg-success-soft text-success" : "border-accent/25 bg-accent-soft text-accent",
              )}
            >
              {eyebrow}
            </span>
            <h2 className="mt-4 text-[1.75rem] font-bold leading-[1.12] tracking-[-0.03em] sm:mt-5 sm:text-[2.75rem]">{title}</h2>
            <p className="t-lead mt-4 max-w-xl">{description}</p>
          </Reveal>
          <RevealGroup className="mt-7 grid gap-x-8 gap-y-5 sm:mt-9 sm:grid-cols-2 sm:gap-y-7">
            {features.map((f) => (
              <RevealItem key={f.title} className="flex gap-4">
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", green ? "bg-success-soft text-success" : "bg-accent-soft text-accent")}>
                  <f.icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="text-[15px] font-semibold">{f.title}</h3>
                  <p className="t-small mt-1">{f.body}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
          <Reveal delay={0.1} className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 sm:mt-9">
            <Button asChild size="lg" variant={green ? "success" : "primary"}>
              <Link href={cta.href}>
                {cta.label} <ArrowRight />
              </Link>
            </Button>
            {note && (
              <span className="inline-flex items-center gap-2 text-[13px] text-muted">
                <ShieldCheck className="size-4 text-success" aria-hidden /> {note}
              </span>
            )}
          </Reveal>
        </div>
        <Reveal delay={0.1} y={28} className={cn("hidden w-full sm:block", reverse && "lg:order-1")}>
          {mockup}
        </Reveal>
      </Container>
    </section>
  );
}

// ── Mockup building blocks (decorative, hidden from assistive tech) ───
function BrowserFrame({ url, children }: { url: string; children: ReactNode }) {
  return (
    <div aria-hidden className="overflow-hidden rounded-2xl border border-border bg-surface shadow-pop">
      <div className="flex items-center gap-1.5 border-b border-border bg-surface-2/60 px-4 py-3">
        <span className="size-2.5 rounded-full bg-[#F87171]" />
        <span className="size-2.5 rounded-full bg-[#FBBF24]" />
        <span className="size-2.5 rounded-full bg-[#4ADE80]" />
        <span className="mx-auto rounded-md border border-border bg-surface px-3 py-0.5 font-mono text-[11px] text-muted">{url}</span>
        <span className="w-10" />
      </div>
      {children}
    </div>
  );
}

function Ring({ value, color }: { value: number; color: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex size-16 shrink-0 items-center justify-center">
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-text/[0.08]" />
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" strokeLinecap="round" stroke={color} strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <span className="text-sm font-bold tabular-nums">{value}%</span>
    </span>
  );
}

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-[12px]">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-muted">{value}%</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-text/[0.07]">
        <div className="h-full rounded-full" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}

// ── Student dashboard mockup ──────────────────────────────────────────
const WEEK = [
  ["M", 46],
  ["T", 62],
  ["W", 38],
  ["T", 74],
  ["F", 58],
  ["S", 92],
  ["S", 50],
] as const;
const MASTERY = "ssgssywgsssygswssygsssgwsyssgssysswgssysgs";

export function StudentMockup() {
  return (
    <BrowserFrame url="lucous.in/lms/student">
      <div className="flex">
        <nav className="hidden w-14 shrink-0 flex-col items-center gap-2 border-r border-border py-4 sm:flex">
          {[Home, Gamepad2, BookOpen, BarChart3, Trophy].map((Icon, i) => (
            <span key={i} className={cn("flex size-9 items-center justify-center rounded-lg", i === 0 ? "bg-primary-soft text-primary" : "text-muted")}>
              <Icon className="size-4" />
            </span>
          ))}
        </nav>
        <div className="min-w-0 flex-1 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[15px] font-semibold">This week</p>
              <p className="text-[12px] text-muted">1,240 XP earned · 6 lessons · 4 games</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-semibold text-primary">
              <Flame className="size-3.5" /> 12-day streak
            </span>
          </div>
          <div className="mt-4 flex h-32 items-end gap-2 rounded-xl border border-border p-3 pb-2">
            {WEEK.map(([d, h], i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <div className={cn("w-full rounded-md", i === 5 ? "bg-success" : "bg-primary/80")} style={{ height: `${h}%` }} />
                <span className="text-[10px] font-medium text-muted">{d}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border p-3">
              <p className="text-[12px] font-semibold">Chapter mastery · Class 1 Maths</p>
              <div className="mt-2.5 grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1">
                {MASTERY.split("").map((c, i) => (
                  <span key={i} className={cn("aspect-square rounded-[3px]", c === "s" ? "bg-success" : c === "y" ? "bg-[#F59E0B]" : c === "w" ? "bg-[#F87171]" : "bg-text/10")} />
                ))}
              </div>
              <div className="mt-2.5 flex gap-3 text-[10px] text-muted">
                <span className="inline-flex items-center gap-1">
                  <span className="size-2 rounded-sm bg-success" />
                  Strong
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="size-2 rounded-sm bg-[#F59E0B]" />
                  Shaky
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="size-2 rounded-sm bg-[#F87171]" />
                  Weak
                </span>
              </div>
            </div>
            <div className="flex flex-col rounded-xl border border-primary/25 bg-primary-soft/50 p-3">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
                <Sparkles className="size-3.5" /> Next best step
              </p>
              <p className="mt-2 text-[12.5px] leading-relaxed">
                Revise <strong>Subtraction</strong>. One game and a quick quiz will bring it back to strong.
              </p>
              <div className="mt-auto flex items-center gap-2 pt-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
                  <div className="h-full w-3/5 rounded-full bg-primary" />
                </div>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary">
                  Start <ArrowRight className="size-3" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}

// ── Teacher dashboard mockup ──────────────────────────────────────────
export function TeacherMockup() {
  return (
    <BrowserFrame url="lucous.in/lms/teacher">
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[15px] font-semibold">Class 1 · Mathematics</p>
            <p className="text-[12px] text-muted">34 students · Chapter 6 this week</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-semibold text-primary">
            <Bell className="size-3.5" /> 3 alerts
          </span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-border p-3.5">
          <Ring value={74} color="#0F7F4A" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold">Class average score</p>
            <p className="text-[11.5px] text-muted">up 8 points since the last chapter test</p>
          </div>
          <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-1 text-[11.5px]">
            <dt className="text-muted">Quizzes auto-graded</dt>
            <dd className="text-right font-bold text-success">100%</dd>
            <dt className="text-muted">Worksheets to grade</dt>
            <dd className="text-right font-bold text-primary">12</dd>
            <dt className="text-muted">Need help</dt>
            <dd className="text-right font-bold text-[#DC2626]">3</dd>
          </dl>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-xl border border-border p-3.5">
            <p className="text-[12px] font-semibold">Mastery by topic</p>
            <Bar label="Numbers 11 to 20" value={82} color="#16A34A" />
            <Bar label="Subtraction" value={46} color="#DC2626" />
            <Bar label="Shapes" value={71} color="#0F7F4A" />
            <Bar label="Patterns" value={64} color="#F59E0B" />
          </div>
          <div className="flex flex-col rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 dark:border-[#7F1D1D] dark:bg-[#2A1414]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#DC2626]">Needs attention</p>
            <ul className="mt-2.5 flex flex-col gap-2 text-[12px]">
              {[
                ["Aarav S.", "Subtraction", "#DC2626"],
                ["Meera J.", "Before and after", "#F59E0B"],
                ["Kabir V.", "Tens and ones", "#F59E0B"],
              ].map(([n, t, c]) => (
                <li key={n} className="flex items-center gap-2">
                  <span className="w-16 font-semibold">{n}</span>
                  <span className="flex-1 truncate text-muted">{t}</span>
                  <span className="size-2 rounded-full" style={{ background: c }} />
                </li>
              ))}
            </ul>
            <p className="mt-auto inline-flex items-center gap-1.5 pt-3 text-[11px] text-muted">
              <Check className="size-3.5 text-success" /> 28 quiz attempts graded instantly
            </p>
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}

// ── Parent dashboard mockup ───────────────────────────────────────────
export function ParentMockup() {
  return (
    <BrowserFrame url="lucous.in/lms/parent">
      <div className="p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">R</span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold">Riya Sharma</p>
            <p className="font-mono text-[11px] text-muted">LC-2026-000123</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-semibold text-primary">
            <Flame className="size-3.5" /> 9 days
          </span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            ["Course progress", "68%", "text-primary"],
            ["Average score", "84%", "text-success"],
            ["Badges", "7", "text-[#D97706]"],
          ].map(([l, v, c]) => (
            <div key={l} className="rounded-xl border border-border p-2.5 text-center">
              <p className={cn("text-lg font-bold tabular-nums", c)}>{v}</p>
              <p className="text-[10.5px] text-muted">{l}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1.2fr_1fr]">
          <div className="rounded-xl border border-border p-3.5">
            <p className="text-[12px] font-semibold">Recent activity</p>
            <ul className="mt-2.5 flex flex-col gap-2.5 text-[12px]">
              {(
                [
                  [Star, "Scored 90% in Balloon Pop Sums", "text-[#D97706]"],
                  [Check, "Completed Chapter 4 quiz", "text-success"],
                  [ClipboardCheck, "Worksheet graded: 9 / 10", "text-primary"],
                ] as const
              ).map(([Icon, t, c]) => (
                <li key={t} className="flex items-center gap-2">
                  <Icon className={cn("size-3.5 shrink-0", c)} />
                  <span className="truncate">{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-success/25 bg-success-soft/60 p-3.5">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-success">
              <CalendarDays className="size-3.5" /> Coming up
            </p>
            <p className="mt-2 text-[12.5px] font-semibold">Worksheet 5 due Friday</p>
            <p className="text-[11.5px] text-muted">Numbers 11 to 20</p>
            <p className="mt-3 text-[12.5px] font-semibold">Revise together</p>
            <p className="text-[11.5px] text-muted">Subtraction · 58%</p>
          </div>
        </div>
      </div>
    </BrowserFrame>
  );
}
