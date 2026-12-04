import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  HeartHandshake,
  ListChecks,
  Lock,
  MailCheck,
  PlayCircle,
  Quote,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  UsersRound,
  Volume2,
} from "lucide-react";
import { TESTIMONIALS } from "@/content/testimonials";
import { ACTIVITIES } from "@/lib/activities";
import { CourseCard } from "@/components/courses/course-card";
import { Button } from "@/components/ui/button";
import { LevelRing, StreakFlame } from "@/components/ui/gamification";
import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Container, EmptyState, SectionHeading } from "@/components/ui/misc";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/motion";
import { Progress } from "@/components/ui/progress";
import { listFeaturedCourses } from "@/lib/queries/courses";

const PILLARS = [
  { icon: PlayCircle, label: "Bite-sized videos" },
  { icon: FlaskConical, label: "Hands-on simulations" },
  { icon: Gamepad2, label: "Educational games" },
  { icon: ListChecks, label: "Quizzes & tests" },
  { icon: ClipboardCheck, label: "Graded assignments" },
  { icon: BarChart3, label: "Weak-topic reports" },
  { icon: Trophy, label: "XP, streaks & badges" },
  { icon: HeartHandshake, label: "Parent dashboard" },
];

const PATH = [
  { icon: PlayCircle, title: "Watch", body: "A short, friendly video explains one idea with everyday examples.", tone: "from-[#6D28D9] to-[#8B5CF6]" },
  { icon: FlaskConical, title: "Explore", body: "A simulation lets learners move, build and test the idea themselves.", tone: "from-[#7C3AED] to-[#A78BFA]" },
  { icon: Gamepad2, title: "Play", body: "A 10-round game with stars and read-aloud turns practice into fun.", tone: "from-[#8B5CF6] to-[#C084FC]" },
  { icon: ListChecks, title: "Check", body: "A quick quiz shows what stuck, with explanations for every answer.", tone: "from-[#9333EA] to-[#C084FC]" },
  { icon: ClipboardCheck, title: "Practise", body: "A printable worksheet, uploaded and graded with teacher feedback.", tone: "from-[#A855F7] to-[#E879F9]" },
];

const ACTIVITY_EMOJI: Record<string, string> = {
  "village-detective": "🔍",
  "shape-sorter": "🔷",
  "count-and-catch": "🫧",
  "balloon-pop": "🎈",
  "number-train": "🚂",
  "order-rocket": "🚀",
  "pattern-party": "🎉",
  "mini-market": "🛒",
  "position-playground": "🐶",
  "roll-or-slide": "🛝",
  "ten-frame": "🔟",
  "number-line-hop": "🐸",
  "tens-and-ones": "🪵",
  "pictograph-maker": "📊",
  "hundred-chart": "💯",
  "clock-and-coins": "⏰",
};
const SHOWCASE = ["balloon-pop", "number-train", "roll-or-slide", "mini-market", "number-line-hop", "pattern-party"]
  .map((k) => ACTIVITIES.find((a) => a.key === k)!)
  .filter(Boolean);

const ROLES = [
  {
    icon: GraduationCap,
    who: "Students",
    title: "A course player that feels like a game",
    points: ["Course map with progress for every chapter", "Sticky notes and mark-for-review", "Real exam interface with timer and palette", "XP, levels, streaks and badges"],
  },
  {
    icon: HeartHandshake,
    who: "Parents",
    title: "Know exactly how your child is doing",
    points: ["Progress, scores and recent activity", "Weak topics to revise together", "Assignments, marks and teacher feedback", "A calendar of classes and due dates"],
  },
  {
    icon: UsersRound,
    who: "Teachers",
    title: "Everything to run a modern class",
    points: ["Drag-and-drop course builder", "Quizzes and exams with 5 question types", "Ready-made games, or upload your own", "Grading queue and class analytics"],
  },
];

const STEPS = [
  { icon: Search, title: "Pick a course", body: "Browse courses by class, subject and level." },
  { icon: MailCheck, title: "Verify & pay", body: "Confirm your email with a one-time code and pay securely with Razorpay." },
  { icon: Sparkles, title: "Instant access", body: "Your learner account is created automatically, with login details by email." },
  { icon: BarChart3, title: "Watch progress grow", body: "Learners play and learn; parents follow along from their own dashboard." },
];

const FAQS = [
  {
    q: "Which age groups are Lucous courses for?",
    a: "Courses are built class by class. Class 1 – Maths is designed for 5 to 7 year olds, with big buttons, colourful visuals and instructions that can be read aloud.",
  },
  {
    q: "Do I need to install anything?",
    a: "No. Lucous runs in any modern browser on a laptop, tablet or phone. Games and simulations play right inside the lesson.",
  },
  {
    q: "How do parents follow progress?",
    a: "Parents get their own login and can link their child's account. They see progress, scores, weak topics, assignments, teacher feedback and the class calendar.",
  },
  {
    q: "How does payment work?",
    a: "Checkout is handled by Razorpay with UPI, cards, net banking and wallets. Access starts immediately after payment and an invoice is emailed to you.",
  },
  {
    q: "Can I get a refund?",
    a: "Yes, refunds follow our refund policy. You can read the details on the Refund Policy page or contact us for help.",
  },
];

export default async function HomePage() {
  const featured = await listFeaturedCourses(3);

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative isolate -mt-[72px] overflow-hidden pt-[72px] grain">
        <GlowBlobs />
        <div aria-hidden className="absolute inset-0 -z-10 bg-dots opacity-60 [mask-image:radial-gradient(ellipse_at_top,#000_20%,transparent_70%)]" />
        <Container className="grid items-center gap-16 pb-20 pt-[72px] sm:pb-28 sm:pt-24 lg:grid-cols-[1.1fr_1fr]">
          <div className="flex flex-col items-start">
            <Reveal>
              <Link
                href="/courses"
                className="group inline-flex items-center gap-2 rounded-full border border-primary/20 bg-surface/80 py-1 pl-1 pr-3 text-xs font-medium shadow-soft backdrop-blur transition hover:border-primary/40"
              >
                <span className="rounded-full bg-brand px-2.5 py-1 text-[11px] font-semibold text-white">New</span>
                Class 1 – Maths with 16 games &amp; simulations
                <ArrowRight className="size-3.5 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </Reveal>
            <Reveal delay={0.08}>
              <h1 className="mt-7 text-5xl font-bold leading-[1.02] tracking-tightest sm:text-6xl lg:text-7xl">
                Learning that feels <span className="text-gradient">like play</span>
              </h1>
            </Reveal>
            <Reveal delay={0.16}>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
                India&rsquo;s gamified learning platform. Every chapter moves from a short video to a hands-on simulation, a game, a quiz and a worksheet, so
                children understand first and then remember.
              </p>
            </Reveal>
            <Reveal delay={0.24} className="mt-10 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Button asChild size="lg" variant="gradient" className="h-14 px-8 text-base shadow-glow">
                <Link href="/courses">
                  Explore courses <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary" className="h-14 px-8 text-base">
                <Link href="/lms/login">Sign in to learn</Link>
              </Button>
            </Reveal>
            <Reveal delay={0.32}>
              <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
                {[
                  { icon: ShieldCheck, t: "Secure Razorpay checkout" },
                  { icon: Sparkles, t: "Instant access" },
                  { icon: HeartHandshake, t: "Parent dashboard" },
                ].map(({ icon: Icon, t }) => (
                  <li key={t} className="inline-flex items-center gap-2">
                    <Icon className="size-4 text-primary" aria-hidden /> {t}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          {/* Product glimpse */}
          <Reveal delay={0.2} y={32} className="relative mx-auto w-full max-w-lg" aria-hidden>
            <div className="relative rounded-[2rem] bg-surface/85 p-2 shadow-glow ring-gradient backdrop-blur-xl">
              <div className="flex items-center gap-1.5 px-4 pb-2 pt-2">
                <span className="size-2.5 rounded-full bg-[#F87171]" />
                <span className="size-2.5 rounded-full bg-[#FBBF24]" />
                <span className="size-2.5 rounded-full bg-[#34D399]" />
                <span className="ml-3 h-5 flex-1 rounded-full bg-surface-2" />
              </div>
              <div className="grid gap-2 rounded-[1.6rem] bg-surface-2/70 p-3 sm:grid-cols-[0.9fr_1.4fr]">
                <div className="hidden flex-col gap-1.5 rounded-2xl bg-surface p-3 sm:flex">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-muted">Course map</p>
                  {[
                    ["Video", true],
                    ["Simulation", true],
                    ["Game", false],
                    ["Quiz", false],
                    ["Worksheet", false],
                  ].map(([l, done], i) => (
                    <div key={l as string} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs ${i === 2 ? "bg-primary-soft font-semibold text-primary" : ""}`}>
                      <CheckCircle2 className={`size-3.5 ${done ? "text-success" : "text-border"}`} />
                      {l as string}
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-2">
                  <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#F5F3FF] to-[#EDE9FE] p-4 text-[#1E1B4B]">
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold">🎈 Balloon Pop Sums</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11px] font-bold">
                        <Star className="size-3 fill-[#F59E0B] text-[#F59E0B]" /> 7
                      </span>
                    </div>
                    <p className="mt-4 text-center text-3xl font-bold text-[#6D28D9]">4 + 3 = ?</p>
                    <div className="mt-4 flex justify-center gap-3">
                      {[["6", "#8B5CF6"], ["7", "#EC4899"], ["5", "#F59E0B"]].map(([n, c], i) => (
                        <span
                          key={n}
                          className="flex h-14 w-11 animate-float items-center justify-center rounded-[50%] text-lg font-bold text-white shadow-[inset_-5px_-6px_0_rgba(0,0,0,0.12)]"
                          style={{ background: c, animationDelay: `${i * 0.6}s` }}
                        >
                          {n}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl bg-surface p-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-muted">Chapter progress</p>
                      <Progress value={64} size="sm" className="mt-2 w-32" />
                    </div>
                    <LevelRing xp={430} size={56} />
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-7 -left-4 hidden animate-float rounded-2xl border border-border bg-surface px-4 py-3 shadow-lift sm:block">
              <StreakFlame days={12} />
            </div>
            <div className="absolute -right-4 -top-6 hidden rounded-2xl border border-border bg-surface px-4 py-3 shadow-lift sm:block" style={{ animation: "float 7s ease-in-out 1s infinite" }}>
              <p className="text-[11px] text-muted">Parent update</p>
              <p className="text-sm font-semibold">Quiz passed · 90% 🎉</p>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* ── Pillars strip ────────────────────────────────────────────── */}
      <section aria-label="What every course includes" className="border-y border-border bg-surface/60 py-6 backdrop-blur">
        <div className="mask-fade-x overflow-hidden">
          <ul className="flex w-max animate-marquee gap-10 pr-10">
            {[...PILLARS, ...PILLARS].map((p, i) => (
              <li key={i} aria-hidden={i >= PILLARS.length} className="flex items-center gap-2.5 whitespace-nowrap text-sm font-medium text-muted">
                <span className="flex size-8 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <p.icon className="size-4" aria-hidden />
                </span>
                {p.label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Learning path ────────────────────────────────────────────── */}
      <section className="py-24 sm:py-28">
        <Container>
          <SectionHeading
            eyebrow="The Lucous method"
            title={
              <>
                One proven rhythm in <span className="text-gradient">every chapter</span>
              </>
            }
            description="Children don't just watch. They explore, play, check and practise, so every idea is understood before it is tested."
            align="center"
          />
          <RevealGroup className="relative mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            <div aria-hidden className="absolute left-[10%] right-[10%] top-9 hidden h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent lg:block" />
            {PATH.map((s, i) => (
              <RevealItem key={s.title} className="relative flex flex-col items-center rounded-3xl border border-border bg-surface p-6 text-center shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift">
                <span className={`relative flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br ${s.tone} text-white shadow-glow`}>
                  <s.icon className="size-6" aria-hidden />
                  <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full border-2 border-surface bg-text text-[11px] font-bold text-bg">{i + 1}</span>
                </span>
                <h3 className="mt-5 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ── Featured courses ─────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden bg-surface-2/50 py-24 sm:py-28">
        <div aria-hidden className="absolute inset-0 -z-10 bg-dots opacity-40" />
        <Container>
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeading eyebrow="Featured courses" title="Start with a favourite" description="Complete, chapter-by-chapter courses with everything included." />
            <Button asChild variant="secondary" size="lg">
              <Link href="/courses">
                View all courses <ArrowRight />
              </Link>
            </Button>
          </div>
          {featured.length ? (
            <RevealGroup className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((c, i) => (
                <RevealItem key={c.id}>
                  <CourseCard course={c} priority={i === 0} />
                </RevealItem>
              ))}
            </RevealGroup>
          ) : (
            <EmptyState className="mt-12" title="Courses are on their way" description="New courses are being prepared. Check back soon!" />
          )}
        </Container>
      </section>

      {/* ── Games showcase ───────────────────────────────────────────── */}
      <section className="py-24 sm:py-28">
        <Container className="grid gap-14 lg:grid-cols-[0.9fr_1.4fr] lg:items-center">
          <div className="flex flex-col gap-6">
            <SectionHeading
              eyebrow="Games & simulations"
              title={
                <>
                  Practice they <span className="text-gradient">ask for</span>
                </>
              }
              description="Built-in games and simulations made for young learners: 10 quick rounds, instant feedback, stars to win and instructions that are read aloud."
            />
            <ul className="flex flex-col gap-3 text-sm">
              {[
                { icon: Volume2, t: "Read-aloud instructions for early readers" },
                { icon: Star, t: "Stars, XP and badges for every win" },
                { icon: BarChart3, t: "Every score feeds the progress report" },
                { icon: Lock, t: "Safe, ad-free and runs in the browser" },
              ].map(({ icon: Icon, t }) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <RevealGroup className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {SHOWCASE.map((a, i) => (
              <RevealItem
                key={a.key}
                className={`group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-surface p-5 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-glow ${i % 3 === 1 ? "sm:translate-y-6" : ""}`}
              >
                <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F5F3FF] to-[#E9D5FF] text-3xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" aria-hidden>
                  {ACTIVITY_EMOJI[a.key]}
                </span>
                <span className="mt-4 text-[10px] font-semibold uppercase tracking-widest text-primary">{a.kind}</span>
                <h3 className="mt-1 text-base font-bold leading-snug">{a.title}</h3>
                <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted">{a.blurb}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ── For everyone ─────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden py-24 sm:py-28">
        <GlowBlobs variant="subtle" />
        <Container>
          <SectionHeading eyebrow="One platform" title="Built for students, parents and teachers" align="center" />
          <RevealGroup className="mt-14 grid gap-6 lg:grid-cols-3">
            {ROLES.map((r) => (
              <RevealItem key={r.who} className="relative flex flex-col rounded-3xl bg-surface p-8 shadow-card ring-gradient transition duration-300 hover:-translate-y-1 hover:shadow-glow">
                <div className="flex items-center gap-3">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-brand text-white shadow-glow">
                    <r.icon className="size-6" aria-hidden />
                  </span>
                  <span className="text-sm font-semibold uppercase tracking-widest text-primary">{r.who}</span>
                </div>
                <h3 className="mt-6 text-2xl font-bold leading-snug">{r.title}</h3>
                <ul className="mt-6 flex flex-col gap-3">
                  {r.points.map((p) => (
                    <li key={p} className="flex items-start gap-3 text-sm">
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
      <section className="py-24 sm:py-28">
        <Container>
          <SectionHeading eyebrow="Getting started" title="From curious to confident in four steps" align="center" />
          <RevealGroup className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <RevealItem key={s.title} className="relative overflow-hidden rounded-3xl border border-border bg-surface p-7 shadow-card">
                <span className="absolute -right-2 -top-4 text-8xl font-bold leading-none text-primary/[0.07]" aria-hidden>
                  {i + 1}
                </span>
                <div className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                  <s.icon className="size-5" aria-hidden />
                </div>
                <h3 className="mt-6 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ── Testimonials ─────────────────────────────────────────────── */}
      <section className="bg-surface-2/50 py-24 sm:py-28">
        <Container>
          <SectionHeading eyebrow="Voices" title="Loved by learners and parents" align="center" />
          <RevealGroup className="mt-14 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <RevealItem key={t.name}>
                <figure className="flex h-full flex-col rounded-3xl border border-border bg-surface p-8 shadow-card">
                  <div className="flex items-center justify-between">
                    <Quote className="size-7 text-primary" aria-hidden />
                    <span className="flex gap-0.5" aria-label="5 out of 5">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className="size-4 fill-[#F59E0B] text-[#F59E0B]" aria-hidden />
                      ))}
                    </span>
                  </div>
                  <blockquote className="mt-5 flex-1 text-lg font-medium leading-relaxed">“{t.quote}”</blockquote>
                  <figcaption className="mt-7 flex items-center gap-3 border-t border-border pt-5 text-sm">
                    <span className="flex size-10 items-center justify-center rounded-full bg-brand text-sm font-bold text-white" aria-hidden>
                      {t.name.charAt(0)}
                    </span>
                    <span>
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
      <section className="py-24 sm:py-28">
        <Container className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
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
              <details key={f.q} className="group rounded-3xl border border-border bg-surface p-5 shadow-card open:shadow-card">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────── */}
      <section className="pb-8 pt-4">
        <Container>
          <Reveal className="relative isolate overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#4C1D95] via-[#6D28D9] to-[#9333EA] px-6 py-20 text-center text-white shadow-glow sm:px-16 sm:py-24">
            <div aria-hidden className="absolute -left-24 -top-24 -z-10 size-96 rounded-full bg-[#C084FC] opacity-40 blur-3xl" />
            <div aria-hidden className="absolute -bottom-32 -right-16 -z-10 size-96 rounded-full bg-[#F0ABFC] opacity-30 blur-3xl" />
            <div aria-hidden className="absolute inset-0 -z-10 opacity-20 [background-image:radial-gradient(rgb(255_255_255/0.5)_1px,transparent_1px)] [background-size:24px_24px]" />
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] backdrop-blur">
              <BookOpenCheck className="size-4" aria-hidden /> Lucous
            </span>
            <h2 lang="hi" className="mx-auto mt-6 max-w-4xl font-hindi text-5xl font-extrabold leading-[1.25] tracking-normal sm:text-6xl lg:text-7xl">
              खेलेगा इंडिया, <span className="bg-gradient-to-r from-[#FDE68A] via-[#FBCFE8] to-[#F5D0FE] bg-clip-text text-transparent">तो सीखेगा इंडिया</span>
            </h2>
            <p className="mx-auto mt-5 max-w-lg text-base text-white/80 sm:text-lg">When India plays, India learns. Enrol in minutes; your account is created automatically after payment.</p>
            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-14 bg-white px-8 text-base text-[#5B21B6] hover:bg-white/90">
                <Link href="/courses">
                  Find your course <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-14 border-white/30 px-8 text-base text-white hover:bg-white/10">
                <Link href="/contact">Talk to us</Link>
              </Button>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
