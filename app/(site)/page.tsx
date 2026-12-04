import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CalendarCheck2,
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  FileText,
  FlaskConical,
  Gamepad2,
  HeartHandshake,
  Layers3,
  ListChecks,
  Lock,
  MailCheck,
  Map as MapIcon,
  MessageCircle,
  PiggyBank,
  PlayCircle,
  Puzzle,
  Quote,
  Rocket,
  Search,
  Shapes,
  Sparkles,
  Star,
  Target,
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
import { Container, EmptyState, SectionHeading } from "@/components/ui/misc";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/motion";
import { getPublicCourses } from "@/lib/queries/public";
import { HomeHero } from "@/components/site/home-hero";
import { ParentMockup, Showcase, StudentMockup, TeacherMockup } from "@/components/site/showcase";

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
  { q: "Can I get a refund?", a: "No. All course purchases are final: once your payment succeeds and the course is unlocked, it can't be cancelled or refunded. Please try the free preview lessons first. If money was deducted but the course didn't unlock, or you were charged twice, contact us and the extra amount is returned." },
];

export default async function HomePage() {
  const courses = await getPublicCourses();

  return (
    <>
      <HomeHero />

      {/* ── Courses (right after the hero) ───────────────────────────── */}
      <section className="section">
        <Container>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end sm:gap-6">
            <SectionHeading eyebrow="Our courses" title="Start learning today" description="Complete, chapter-by-chapter courses. Every chapter has a video, a simulation, a game, a quiz and a worksheet." />
            <Button asChild variant="secondary" className="w-fit">
              <Link href="/courses">
                View all courses <ArrowRight />
              </Link>
            </Button>
          </div>
          {courses.length ? (
            <RevealGroup className="rail mt-6 grid gap-5 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3">
              {courses.slice(0, 6).map((c, i) => (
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
      <section id="how-it-works" className="section scroll-mt-16">
        <Container>
          <SectionHeading
            eyebrow="The Lucous method"
            title="One proven rhythm in every chapter"
            description="Children don't just watch. They explore, play, check and practise, so every idea is understood before it is tested."
            align="center"
          />
          <RevealGroup className="relative mt-8 grid gap-3 sm:mt-12 sm:grid-cols-2 sm:gap-5 lg:grid-cols-5">
            <div aria-hidden className="absolute left-[10%] right-[10%] top-[52px] hidden border-t border-dashed border-primary/30 lg:block" />
            {PATH.map((s, i) => (
              <RevealItem key={s.title} className="surface-pop relative flex items-center gap-4 p-4 text-left sm:flex-col sm:items-center sm:gap-0 sm:p-6 sm:text-center sm:last:col-span-2 lg:last:col-span-1">
                <span className="relative flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-glow sm:size-12">
                  <s.icon className="size-5" aria-hidden />
                  <span className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-success text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                </span>
                <div className="min-w-0">
                  <h3 className="t-h3 sm:mt-4">{s.title}</h3>
                  <p className="t-small mt-0.5 sm:mt-1.5">{s.body}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ── Dashboards ───────────────────────────────────────────────── */}
      <div className="border-t border-border bg-surface-2/50">
        <Showcase
          eyebrow="Student dashboard"
          title={
            <>
              Your whole learning life,
              <br className="hidden sm:block" /> on one screen.
            </>
          }
          description="No more guessing what to study. Every lesson, game and quiz feeds one dashboard that turns results into the next step."
          features={[
            { icon: Trophy, title: "XP, levels and badges", body: "Every lesson, game and test feeds one progress system." },
            { icon: CalendarCheck2, title: "Streaks and deadlines", body: "Daily streaks plus a calendar of quizzes and worksheets due." },
            { icon: MapIcon, title: "Course map", body: "Chapter-by-chapter progress with mark-for-review and notes." },
            { icon: Target, title: "Weak-topic radar", body: "Scores roll up by topic, so revision goes where it matters." },
          ]}
          cta={{ href: "/courses", label: "Start learning" }}
          note="Safe and ad-free. Data never sold."
          mockup={<StudentMockup />}
        />
      </div>
      <Showcase
        eyebrow="Teacher dashboard"
        tone="green"
        reverse
        title="Teach more. Grade less."
        description="Everything a teacher does after class, from grading to spotting who needs help, is organised in one place."
        features={[
          { icon: ClipboardCheck, title: "Instant quiz grading", body: "Quizzes and tests are marked the moment learners submit." },
          { icon: UsersRound, title: "Class weak-topic view", body: "See which concept the class is struggling with while there is time to fix it." },
          { icon: Gamepad2, title: "Ready-made activities", body: "Add built-in games and simulations, or upload your own HTML." },
          { icon: FileText, title: "Worksheet grading", body: "A grading queue with marks and written feedback for every submission." },
        ]}
        cta={{ href: "/contact", label: "Teach with Lucous" }}
        note="Every class's data stays private."
        mockup={<TeacherMockup />}
      />
      <div className="border-y border-border bg-surface-2/50">
        <Showcase
          eyebrow="Parent dashboard"
          title={
            <>
              Know exactly how
              <br className="hidden sm:block" /> your child is doing.
            </>
          }
          description="A parent login that shows real progress, not just attendance, so you know when to cheer and when to help."
          features={[
            { icon: BarChart3, title: "Progress at a glance", body: "Course progress, scores and recent activity in one view." },
            { icon: Target, title: "What to revise", body: "Weak topics highlighted so you can practise together." },
            { icon: ClipboardCheck, title: "Marks and feedback", body: "Every graded worksheet with the teacher's comments." },
            { icon: CalendarDays, title: "Shared calendar", body: "Classes, quizzes and due dates, all in one place." },
          ]}
          cta={{ href: "/lms/login", label: "Parent sign in" }}
          note="Linked securely with your child's Learner ID."
          mockup={<ParentMockup />}
        />
      </div>

      {/* ── Games showcase ───────────────────────────────────────────── */}
      <section className="section">
        <Container className="grid gap-8 sm:gap-12 lg:grid-cols-[1fr_1.35fr] lg:items-center lg:gap-16">
          <div className="flex flex-col gap-6 sm:gap-8">
            <SectionHeading
              eyebrow="Games and simulations"
              title="Practice children ask for"
              description="Built-in games and simulations made for young learners: quick rounds, instant feedback, stars to win and instructions read aloud."
            />
            <ul className="grid grid-cols-2 gap-3">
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
          <RevealGroup className="rail grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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

      {/* ── How it works ─────────────────────────────────────────────── */}
      <section className="section">
        <Container>
          <SectionHeading eyebrow="Getting started" title="From curious to confident in four steps" align="center" />
          <RevealGroup className="mt-8 grid gap-3 sm:mt-12 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <RevealItem key={s.title} className="surface-pop relative flex items-start gap-4 overflow-hidden p-4 sm:block sm:p-6">
                <span className="absolute right-5 top-4 text-4xl font-bold leading-none text-text/[0.06]" aria-hidden>
                  0{i + 1}
                </span>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <s.icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 pr-8 sm:pr-0">
                  <h3 className="t-h3 sm:mt-5">{s.title}</h3>
                  <p className="t-small mt-0.5 sm:mt-1.5">{s.body}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ── Testimonials ─────────────────────────────────────────────── */}
      <section className="section border-y border-border bg-surface-2/60">
        <Container>
          <SectionHeading eyebrow="Voices" title="Loved by learners and parents" align="center" />
          <RevealGroup className="rail mt-8 grid gap-5 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <RevealItem key={t.name} className="h-full">
                <figure className="surface-pop flex h-full flex-col p-5 sm:p-7">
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
