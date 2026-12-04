import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  HeartHandshake,
  Layers3,
  ListChecks,
  Lock,
  MailCheck,
  MessageCircle,
  PiggyBank,
  PlayCircle,
  Puzzle,
  Quote,
  Rocket,
  Search,
  ShieldCheck,
  Shapes,
  Sparkles,
  Star,
  TrainFront,
  Trophy,
  UsersRound,
  Volume2,
  type LucideIcon,
} from "lucide-react";
import { TESTIMONIALS } from "@/content/testimonials";
import { ACTIVITIES } from "@/lib/activities";
import { CourseCard } from "@/components/courses/course-card";
import { Button } from "@/components/ui/button";
import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Container, EmptyState, SectionHeading } from "@/components/ui/misc";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/motion";
import { Progress } from "@/components/ui/progress";
import { listFeaturedCourses } from "@/lib/queries/courses";

const PILLARS: { icon: LucideIcon; label: string }[] = [
  { icon: PlayCircle, label: "Bite-sized videos" },
  { icon: FlaskConical, label: "Hands-on simulations" },
  { icon: Gamepad2, label: "Educational games" },
  { icon: ListChecks, label: "Quizzes and tests" },
  { icon: ClipboardCheck, label: "Graded assignments" },
  { icon: BarChart3, label: "Weak-topic reports" },
  { icon: Trophy, label: "XP, streaks and badges" },
  { icon: HeartHandshake, label: "Parent dashboard" },
];

const PATH: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: PlayCircle, title: "Watch", body: "A short video explains one idea with everyday examples." },
  { icon: FlaskConical, title: "Explore", body: "A simulation lets learners move, build and test the idea." },
  { icon: Gamepad2, title: "Play", body: "A 10-round game turns practice into something fun." },
  { icon: ListChecks, title: "Check", body: "A quick quiz shows what stuck, with explanations." },
  { icon: ClipboardCheck, title: "Practise", body: "A worksheet, uploaded and graded with teacher feedback." },
];

const ACTIVITY_ICON: Record<string, LucideIcon> = {
  "balloon-pop": Sparkles,
  "number-train": TrainFront,
  "roll-or-slide": Shapes,
  "mini-market": PiggyBank,
  "number-line-hop": Rocket,
  "pattern-party": Puzzle,
};
const SHOWCASE = Object.keys(ACTIVITY_ICON)
  .map((k) => ACTIVITIES.find((a) => a.key === k))
  .filter((a): a is (typeof ACTIVITIES)[number] => Boolean(a));

const ROLES: { icon: LucideIcon; who: string; title: string; points: string[] }[] = [
  {
    icon: GraduationCap,
    who: "Students",
    title: "A course player that feels like a game",
    points: ["Course map with progress for every chapter", "Sticky notes and mark for review", "Real exam interface with timer", "XP, levels, streaks and badges"],
  },
  {
    icon: HeartHandshake,
    who: "Parents",
    title: "Know exactly how your child is doing",
    points: ["Progress, scores and recent activity", "Weak topics to revise together", "Assignments, marks and feedback", "Calendar of classes and due dates"],
  },
  {
    icon: UsersRound,
    who: "Teachers",
    title: "Everything to run a modern class",
    points: ["Drag-and-drop course builder", "Quizzes and exams, 5 question types", "Ready-made games, or upload your own", "Grading queue and class analytics"],
  },
];

const STEPS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Search, title: "Pick a course", body: "Browse courses by class, subject and level." },
  { icon: MailCheck, title: "Verify and pay", body: "Confirm your email with a one-time code and pay securely with Razorpay." },
  { icon: Sparkles, title: "Instant access", body: "Your learner account is created automatically and login details are emailed." },
  { icon: BarChart3, title: "Watch progress grow", body: "Learners play and learn while parents follow along from their dashboard." },
];

const FAQS = [
  {
    q: "Which age groups are Lucous courses for?",
    a: "Courses are built class by class. Class 1 – Maths is designed for 5 to 7 year olds, with large buttons, clear visuals and instructions that can be read aloud.",
  },
  { q: "Do I need to install anything?", a: "No. Lucous runs in any modern browser on a laptop, tablet or phone. Games and simulations play right inside the lesson." },
  {
    q: "How do parents follow progress?",
    a: "Parents get their own login and link their child's account. They see progress, scores, weak topics, assignments, teacher feedback and the class calendar.",
  },
  { q: "How does payment work?", a: "Checkout is handled by Razorpay with UPI, cards, net banking and wallets. Access starts immediately and an invoice is emailed to you." },
  { q: "Can I get a refund?", a: "Yes. Refunds follow our refund policy, which you can read on the Refund Policy page, or contact us and we will help." },
];

export default async function HomePage() {
  const featured = await listFeaturedCourses(3);

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative isolate -mt-16 overflow-hidden pt-16">
        <GlowBlobs />
        <div aria-hidden className="absolute inset-0 -z-10 bg-dots opacity-50 [mask-image:radial-gradient(ellipse_at_top,#000_25%,transparent_70%)]" />
        <Container className="grid items-center gap-14 py-16 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-24">
          <div className="flex flex-col items-start">
            <Reveal>
              <Link
                href="/courses"
                className="group inline-flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-3 text-[13px] font-medium shadow-soft transition-colors hover:border-primary/30"
              >
                <span className="rounded-full bg-success px-2 py-0.5 text-[11px] font-semibold text-white">New</span>
                Class 1 – Maths with 16 games and simulations
                <ArrowRight className="size-3.5 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </Reveal>
            <Reveal delay={0.06}>
              <h1 className="t-display mt-6">
                Learning that feels <span className="text-gradient">like play</span>
              </h1>
            </Reveal>
            <Reveal delay={0.12}>
              <p className="t-lead mt-5 max-w-xl">
                Videos, simulations, games, quizzes and worksheets in one guided path. Children understand first, practise by playing, and parents see
                every step of progress.
              </p>
            </Reveal>
            <Reveal delay={0.18} className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Button asChild size="lg">
                <Link href="/courses">
                  Explore courses <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/lms/login">Sign in to learn</Link>
              </Button>
            </Reveal>
            <Reveal delay={0.24}>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] font-medium text-muted">
                {[
                  { icon: ShieldCheck, t: "Secure Razorpay checkout" },
                  { icon: Sparkles, t: "Instant access" },
                  { icon: HeartHandshake, t: "Parent dashboard" },
                ].map(({ icon: Icon, t }) => (
                  <li key={t} className="inline-flex items-center gap-2">
                    <Icon className="size-4 text-success" aria-hidden /> {t}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          {/* Product preview */}
          <Reveal delay={0.15} y={24} className="relative mx-auto w-full max-w-[520px]" aria-hidden>
            <div className="rounded-2xl border border-border bg-surface p-2 shadow-pop">
              <div className="flex items-center gap-1.5 px-3 py-2">
                <span className="size-2.5 rounded-full bg-[#F87171]" />
                <span className="size-2.5 rounded-full bg-[#FBBF24]" />
                <span className="size-2.5 rounded-full bg-[#4ADE80]" />
                <span className="ml-3 h-5 flex-1 rounded-md bg-surface-2" />
              </div>
              <div className="grid gap-2 rounded-xl bg-surface-2 p-2.5 sm:grid-cols-[150px_1fr]">
                <div className="hidden flex-col gap-1 rounded-lg bg-surface p-2.5 sm:flex">
                  <p className="px-1.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted">Chapter 4</p>
                  {(
                    [
                      [PlayCircle, "Video", true],
                      [FlaskConical, "Simulation", true],
                      [Gamepad2, "Game", false],
                      [ListChecks, "Quiz", false],
                      [ClipboardCheck, "Worksheet", false],
                    ] as const
                  ).map(([Icon, l, done], i) => (
                    <div key={l} className={`flex items-center gap-2 rounded-md px-1.5 py-1.5 text-[11px] font-medium ${i === 2 ? "bg-primary-soft text-primary" : "text-muted"}`}>
                      {done ? <CheckCircle2 className="size-3.5 text-success" /> : <Icon className="size-3.5" />}
                      {l}
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-2">
                  <div className="rounded-lg bg-gradient-to-br from-[#FFF7ED] to-[#FFEDD5] p-4 text-[#1C1917]">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-white px-2 py-1 text-[11px] font-semibold">
                        <Gamepad2 className="size-3.5 text-[#EA580C]" /> Balloon Pop Sums
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-[11px] font-semibold">
                        <Star className="size-3 fill-[#F59E0B] text-[#F59E0B]" /> 7 / 10
                      </span>
                    </div>
                    <p className="mt-4 text-center text-2xl font-bold text-[#C2410C]">4 + 3 = ?</p>
                    <div className="mt-4 flex justify-center gap-3">
                      {(
                        [
                          ["6", "#F97316"],
                          ["7", "#16A34A"],
                          ["5", "#F59E0B"],
                        ] as const
                      ).map(([n, c], i) => (
                        <span
                          key={n}
                          className="flex h-12 w-10 animate-float items-center justify-center rounded-[50%] text-base font-bold text-white shadow-[inset_-4px_-5px_0_rgba(0,0,0,0.12)]"
                          style={{ background: c, animationDelay: `${i * 0.5}s` }}
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-lg bg-surface p-3">
                    <div className="flex items-center justify-between text-[11px] font-medium">
                      <span className="text-muted">Course progress</span>
                      <span className="tabular-nums">64%</span>
                    </div>
                    <Progress value={64} size="sm" className="mt-2" />
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-5 hidden animate-float items-center gap-2.5 rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-lift sm:flex">
              <span className="flex size-8 items-center justify-center rounded-lg bg-success-soft text-success">
                <Trophy className="size-4" />
              </span>
              <div>
                <p className="text-[11px] text-muted">Badge unlocked</p>
                <p className="text-[13px] font-semibold">Quiz Champion</p>
              </div>
            </div>
            <div className="absolute -right-4 -top-5 hidden items-center gap-2.5 rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-lift sm:flex" style={{ animation: "float 7s ease-in-out 1s infinite" }}>
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <HeartHandshake className="size-4" />
              </span>
              <div>
                <p className="text-[11px] text-muted">Parent update</p>
                <p className="text-[13px] font-semibold">Quiz passed · 90%</p>
              </div>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* ── What's included strip ────────────────────────────────────── */}
      <section aria-label="What every course includes" className="border-y border-border bg-surface py-5">
        <div className="mask-fade-x overflow-hidden">
          <ul className="flex w-max animate-marquee gap-12 pr-12">
            {[...PILLARS, ...PILLARS].map((p, i) => (
              <li key={i} aria-hidden={i >= PILLARS.length} className="flex items-center gap-2.5 whitespace-nowrap text-sm font-medium text-muted">
                <p.icon className="size-4 text-primary" aria-hidden />
                {p.label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Method ───────────────────────────────────────────────────── */}
      <section className="section">
        <Container>
          <SectionHeading
            eyebrow="The Lucous method"
            title="One proven rhythm in every chapter"
            description="Children don't just watch. They explore, play, check and practise, so every idea is understood before it is tested."
            align="center"
          />
          <RevealGroup className="relative mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            <div aria-hidden className="absolute left-[10%] right-[10%] top-[52px] hidden border-t border-dashed border-primary/30 lg:block" />
            {PATH.map((s, i) => (
              <RevealItem key={s.title} className="surface-pop relative flex flex-col items-center p-6 text-center">
                <span className="relative flex size-12 items-center justify-center rounded-xl bg-brand text-white shadow-glow">
                  <s.icon className="size-5" aria-hidden />
                  <span className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-success text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                </span>
                <h3 className="t-h3 mt-4">{s.title}</h3>
                <p className="t-small mt-1.5">{s.body}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ── Featured courses ─────────────────────────────────────────── */}
      <section className="section border-y border-border bg-surface-2/60">
        <Container>
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeading eyebrow="Featured courses" title="Start with a favourite" description="Complete, chapter-by-chapter courses with everything included." />
            <Button asChild variant="secondary">
              <Link href="/courses">
                View all courses <ArrowRight />
              </Link>
            </Button>
          </div>
          {featured.length ? (
            <RevealGroup className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((c, i) => (
                <RevealItem key={c.id} className="h-full">
                  <CourseCard course={c} priority={i === 0} />
                </RevealItem>
              ))}
            </RevealGroup>
          ) : (
            <EmptyState className="mt-10" title="Courses are on their way" description="New courses are being prepared. Check back soon." />
          )}
        </Container>
      </section>

      {/* ── Games showcase ───────────────────────────────────────────── */}
      <section className="section">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:items-center lg:gap-16">
          <div className="flex flex-col gap-8">
            <SectionHeading
              eyebrow="Games and simulations"
              title="Practice children ask for"
              description="Built-in games and simulations made for young learners: quick rounds, instant feedback, stars to win and instructions read aloud."
            />
            <ul className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  [Volume2, "Read-aloud instructions"],
                  [Star, "Stars, XP and badges"],
                  [BarChart3, "Scores feed progress reports"],
                  [Lock, "Safe and ad-free"],
                ] as const
              ).map(([Icon, t]) => (
                <li key={t} className="flex items-center gap-3 text-sm font-medium">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <RevealGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SHOWCASE.map((a) => {
              const Icon = ACTIVITY_ICON[a.key]!;
              const game = a.kind === "game";
              return (
                <RevealItem key={a.key} className="surface-pop group flex flex-col p-5">
                  <span
                    className={`flex size-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 ${game ? "bg-primary-soft text-primary" : "bg-success-soft text-success"}`}
                  >
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className={`mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] ${game ? "text-primary" : "text-success"}`}>{a.kind}</span>
                  <h3 className="mt-1 text-[15px] font-semibold leading-snug">{a.title}</h3>
                  <p className="t-small mt-1.5 line-clamp-2">{a.blurb}</p>
                </RevealItem>
              );
            })}
          </RevealGroup>
        </Container>
      </section>

      {/* ── For everyone ─────────────────────────────────────────────── */}
      <section className="section border-y border-border bg-surface-2/60">
        <Container>
          <SectionHeading eyebrow="One platform" title="Built for students, parents and teachers" align="center" />
          <RevealGroup className="mt-12 grid gap-5 lg:grid-cols-3">
            {ROLES.map((r) => (
              <RevealItem key={r.who} className="surface-pop flex flex-col p-6 sm:p-7">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-brand text-white">
                    <r.icon className="size-5" aria-hidden />
                  </span>
                  <span className="t-eyebrow">{r.who}</span>
                </div>
                <h3 className="mt-5 text-xl font-semibold leading-snug tracking-[-0.01em]">{r.title}</h3>
                <ul className="mt-5 flex flex-col gap-2.5">
                  {r.points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-sm text-muted">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                      {p}
                    </li>
                  ))}
                </ul>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ── How it works ─────────────────────────────────────────────── */}
      <section className="section">
        <Container>
          <SectionHeading eyebrow="Getting started" title="From curious to confident in four steps" align="center" />
          <RevealGroup className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <RevealItem key={s.title} className="surface-pop relative overflow-hidden p-6">
                <span className="absolute right-5 top-4 text-4xl font-bold leading-none text-text/[0.06]" aria-hidden>
                  0{i + 1}
                </span>
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <s.icon className="size-5" aria-hidden />
                </span>
                <h3 className="t-h3 mt-5">{s.title}</h3>
                <p className="t-small mt-1.5">{s.body}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ── Testimonials ─────────────────────────────────────────────── */}
      <section className="section border-y border-border bg-surface-2/60">
        <Container>
          <SectionHeading eyebrow="Voices" title="Loved by learners and parents" align="center" />
          <RevealGroup className="mt-12 grid gap-5 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <RevealItem key={t.name} className="h-full">
                <figure className="surface-pop flex h-full flex-col p-6 sm:p-7">
                  <div className="flex items-center justify-between">
                    <Quote className="size-6 text-primary" aria-hidden />
                    <span className="flex gap-0.5" role="img" aria-label="Rated 5 out of 5">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className="size-3.5 fill-[#F59E0B] text-[#F59E0B]" aria-hidden />
                      ))}
                    </span>
                  </div>
                  <blockquote className="mt-4 flex-1 text-[15px] leading-relaxed">“{t.quote}”</blockquote>
                  <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-5">
                    <span className="flex size-9 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white" aria-hidden>
                      {t.name.charAt(0)}
                    </span>
                    <span className="text-sm">
                      <span className="block font-semibold">{t.name}</span>
                      <span className="text-muted">{t.role}</span>
                    </span>
                  </figcaption>
                </figure>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────── */}
      <section className="section">
        <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <SectionHeading
            eyebrow="FAQ"
            title="Questions parents ask"
            description={
              <>
                Something else on your mind?{" "}
                <Link href="/contact" className="font-medium text-primary hover:underline">
                  Talk to us
                </Link>
                .
              </>
            }
          />
          <div className="flex flex-col gap-3">
            {FAQS.map((f) => (
              <details key={f.q} className="group rounded-xl border border-border bg-surface px-5 py-4 shadow-soft transition-shadow open:shadow-card">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="size-4 shrink-0 text-muted transition-transform duration-300 group-open:rotate-180" aria-hidden />
                </summary>
                <p className="t-body mt-3 animate-fade-up">{f.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────── */}
      <section>
        <Container>
          <Reveal className="relative isolate overflow-hidden rounded-3xl bg-[#1C1917] px-6 py-16 text-center text-white sm:px-12 sm:py-20">
            <div aria-hidden className="absolute -left-24 -top-24 -z-10 size-80 rounded-full bg-[#EA580C] opacity-50 blur-3xl" />
            <div aria-hidden className="absolute -bottom-28 -right-16 -z-10 size-80 rounded-full bg-[#16A34A] opacity-40 blur-3xl" />
            <div aria-hidden className="absolute inset-0 -z-10 opacity-[0.07] [background-image:radial-gradient(rgb(255_255_255)_1px,transparent_1px)] [background-size:22px_22px]" />
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80">
              <Layers3 className="size-3.5" aria-hidden /> Videos + Simulations + Games + Quizzes
            </span>
            <h2 lang="hi" className="mx-auto mt-6 max-w-3xl font-hindi text-[2.5rem] font-extrabold leading-[1.3] text-white sm:text-5xl lg:text-6xl">
              खेलेगा इंडिया, <span className="text-[#FB923C]">तो सीखेगा</span> <span className="text-[#4ADE80]">इंडिया</span>
            </h2>
            <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-white/70">
              When India plays, India learns. Enrol in minutes and your account is created automatically after payment.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/courses">
                  Find your course <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-white/20 text-white hover:bg-white/10">
                <Link href="/contact">
                  <MessageCircle /> Talk to us
                </Link>
              </Button>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
