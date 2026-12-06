import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  Handshake,
  HeartHandshake,
  Laptop,
  Lightbulb,
  LineChart,
  ListChecks,
  Lock,
  MessagesSquare,
  PlayCircle,
  Rocket,
  School,
  ShieldCheck,
  Sparkles,
  Target,
  UserCog,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { InquiryForm } from "@/components/site/inquiry-form";
import { Button } from "@/components/ui/button";
import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Container, SectionHeading } from "@/components/ui/misc";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/motion";

export const metadata: Metadata = {
  title: "Lucous for Schools",
  description:
    "The Lucous School Program brings videos, simulations, educational games, assessments and parent reporting into your classrooms, with onboarding and support for your teachers.",
};

const OUTCOMES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Lightbulb,
    title: "Concepts that click",
    body: "Short videos and hands-on simulations let children see an idea working before they are asked to practise it.",
  },
  {
    icon: Gamepad2,
    title: "Practice children want to do",
    body: "Educational games with instant feedback turn drill into play, so learners practise more without being pushed.",
  },
  {
    icon: LineChart,
    title: "Progress everyone can see",
    body: "Every score rolls up into dashboards for teachers, school leaders and parents, down to the individual topic.",
  },
];

const ROLES: { icon: LucideIcon; who: string; points: string[] }[] = [
  {
    icon: UserCog,
    who: "School leaders",
    points: ["One console for teachers, students and courses", "Enrolment and activity overview", "Termly progress reviews with our team"],
  },
  {
    icon: GraduationCap,
    who: "Teachers",
    points: ["Ready-made chapters to teach from", "Quizzes and tests graded instantly", "Class weak-topic view and grading queue"],
  },
  {
    icon: Sparkles,
    who: "Students",
    points: ["Learn by watching, exploring and playing", "XP, streaks and badges that motivate", "A clear next step after every lesson"],
  },
  {
    icon: HeartHandshake,
    who: "Parents",
    points: ["Their own login linked to their child", "Scores, worksheets and teacher feedback", "Calendar of classes and due dates"],
  },
];

const STEPS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: MessagesSquare, title: "Discovery call", body: "We learn about your classes, boards and goals, then show Lucous working with your syllabus." },
  { icon: Rocket, title: "Classroom pilot", body: "Start with one class or section so teachers and students can try it in real lessons." },
  { icon: UsersRound, title: "Teacher onboarding", body: "Hands-on training for your teachers on the course player, assessments and dashboards." },
  { icon: BarChart3, title: "Rollout and review", body: "Expand to more classes, with a progress review every term to see what's working." },
];

const INCLUDED: { icon: LucideIcon; text: string }[] = [
  { icon: PlayCircle, text: "Chapter videos for every topic" },
  { icon: FlaskConical, text: "Interactive simulations" },
  { icon: Gamepad2, text: "Built-in educational games" },
  { icon: ListChecks, text: "Quizzes and timed tests" },
  { icon: ClipboardCheck, text: "Printable, gradable worksheets" },
  { icon: BarChart3, text: "Teacher and leader dashboards" },
  { icon: HeartHandshake, text: "Parent portal for every family" },
  { icon: Laptop, text: "Works on any browser, no installs" },
];

const PARTNERS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: School, title: "Schools and school groups", body: "Run Lucous across one campus or a whole chain, with a single point of contact." },
  { icon: BookOpenCheck, title: "Tuition and learning centres", body: "Give your batches structured content, games and progress reports for parents." },
  { icon: Handshake, title: "NGOs and CSR programs", body: "Bring playful, measurable learning to the communities you support." },
  { icon: Building2, title: "Education distributors", body: "Represent Lucous in your region and grow with a product schools enjoy using." },
];

const FAQS = [
  {
    q: "Which classes and subjects are available?",
    a: "Class 1 Mathematics is live today, covering the full syllabus in 8 chapters. New classes and subjects are added regularly, and schools in the program get early access.",
  },
  {
    q: "What devices do classrooms need?",
    a: "Any device with a modern web browser: smart boards, laptops, desktops or tablets. Nothing needs to be installed, and students can also continue at home.",
  },
  {
    q: "Does Lucous replace our teachers or textbooks?",
    a: "No. Lucous supports your teachers. Chapters follow the textbook sequence, and teachers stay in charge of pacing, assessments and grading.",
  },
  {
    q: "How is student data protected?",
    a: "Each school's data is private to that school. We never sell data or show ads, and parents only see information about their own child.",
  },
  {
    q: "How is the program priced?",
    a: "Pricing is per student, per academic year, and depends on the classes you choose. We share a clear quote after your demo, with no hidden charges.",
  },
];

const GALLERY: { src: string; alt: string; caption: string }[] = [
  { src: "/images/schools/teacher-classroom.jpg", alt: "Teachers leading a lesson in a colourful classroom", caption: "Teacher-led lessons" },
  { src: "/images/schools/girls-drawing.jpg", alt: "Two girls drawing at a classroom table", caption: "Hands-on activities" },
  { src: "/images/schools/students-smiling.jpg", alt: "Smiling schoolboys in uniform", caption: "Confident learners" },
  { src: "/images/schools/school-friends.jpg", alt: "Three school friends in uniform outdoors", caption: "Learning together" },
];

const DEMO_POINTS: { icon: LucideIcon; text: string }[] = [
  { icon: CalendarCheck2, text: "A time that suits your school" },
  { icon: Target, text: "Tailored to your classes and boards" },
  { icon: Lock, text: "No payment or commitment" },
];

export default function SchoolsPage() {
  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative isolate -mt-16 overflow-hidden border-b border-border pt-16">
        <GlowBlobs />
        <div aria-hidden className="absolute inset-0 -z-10 bg-dots opacity-50 [mask-image:radial-gradient(ellipse_at_top,#000_25%,transparent_70%)]" />
        <Container className="grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div className="flex flex-col items-start">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-success/25 bg-success-soft px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-success">
                <School className="size-3.5" aria-hidden /> Lucous for Schools
              </span>
            </Reveal>
            <Reveal delay={0.06}>
              <h1 className="t-display mt-6">
                Bring learning by playing <span className="text-gradient">into every classroom</span>
              </h1>
            </Reveal>
            <Reveal delay={0.12}>
              <p className="t-lead mt-5 max-w-xl">
                The Lucous School Program gives your teachers ready-to-teach chapters, your students games and simulations they love, and your
                leadership team a clear view of progress across every class.
              </p>
            </Reveal>
            <Reveal delay={0.18} className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Button asChild size="lg">
                <Link href="#demo">
                  <CalendarCheck2 /> Book a free demo
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="#partner">
                  Partner with us <ArrowRight />
                </Link>
              </Button>
            </Reveal>
          </div>

          <Reveal delay={0.12} y={24} className="relative w-full pb-10 sm:pb-12">
            <div className="relative aspect-[16/10] overflow-hidden rounded-3xl shadow-pop ring-1 ring-border">
              <Image
                src="/images/schools/classroom-uniform.jpg"
                alt="Students in school uniform listening attentively in class"
                fill
                priority
                sizes="(min-width: 1024px) 560px, 100vw"
                className="object-cover"
              />
            </div>
            <div className="absolute bottom-0 left-4 w-[44%] overflow-hidden rounded-2xl border-4 border-surface shadow-pop sm:left-6">
              <div className="relative aspect-[4/3]">
                <Image src="/images/schools/primary-class.jpg" alt="Young students working together at a classroom table" fill sizes="260px" className="object-cover" />
              </div>
            </div>
            <div className="absolute bottom-2 right-3 flex items-center gap-2.5 rounded-2xl border border-border bg-surface/95 px-3.5 py-2.5 shadow-pop backdrop-blur sm:bottom-4 sm:right-5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-success-soft text-success">
                <ShieldCheck className="size-5" aria-hidden />
              </span>
              <span className="text-xs leading-tight">
                <span className="block font-semibold text-text">Teacher onboarding</span>
                <span className="text-muted">and support included</span>
              </span>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* ── About the program ────────────────────────────────────────── */}
      <section className="section">
        <Container className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <SectionHeading
            eyebrow="About the program"
            title="More than an app. A learning system for your school."
            description="Lucous combines content, practice and reporting in one place. Teachers save preparation time, students build real understanding, and parents finally see what happens in class."
          />
          <RevealGroup className="grid gap-5">
            {OUTCOMES.map((o) => (
              <RevealItem key={o.title} className="surface-pop flex gap-4 p-5 sm:p-6">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                  <o.icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="t-h3">{o.title}</h3>
                  <p className="t-small mt-1">{o.body}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ── What's included ─────────────────────────────────────────── */}
      <section className="section border-t border-border bg-surface-2/60">
        <Container className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <Reveal y={24} className="relative order-last overflow-hidden rounded-3xl shadow-pop ring-1 ring-border lg:order-first">
            <div className="relative aspect-[4/3]">
              <Image src="/images/schools/classroom-desks.jpg" alt="Children at their desks in a bright classroom" fill sizes="(min-width: 1024px) 520px, 100vw" className="object-cover" />
            </div>
          </Reveal>
          <div>
            <SectionHeading eyebrow="What your school gets" title="Everything a classroom needs, in one place" />
            <RevealGroup className="mt-8 grid gap-3 sm:grid-cols-2">
              {INCLUDED.map(({ icon: Icon, text }) => (
                <RevealItem key={text} className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 text-[13px] font-medium shadow-soft">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  {text}
                </RevealItem>
              ))}
            </RevealGroup>
          </div>
        </Container>
      </section>

      {/* ── Roles ────────────────────────────────────────────────────── */}
      <section className="section border-y border-border bg-surface-2/60">
        <Container>
          <SectionHeading eyebrow="Everyone on the same page" title="Built for every person in your school" align="center" />
          <RevealGroup className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ROLES.map((r) => (
              <RevealItem key={r.who} className="surface-pop flex flex-col p-6">
                <span className="flex size-10 items-center justify-center rounded-xl bg-success-soft text-success">
                  <r.icon className="size-5" aria-hidden />
                </span>
                <h3 className="t-h3 mt-5">{r.who}</h3>
                <ul className="mt-3 flex flex-col gap-2">
                  {r.points.map((p) => (
                    <li key={p} className="flex items-start gap-2 text-[13px] leading-relaxed text-muted">
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                      {p}
                    </li>
                  ))}
                </ul>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ── Gallery ──────────────────────────────────────────────────── */}
      <section className="section pb-0">
        <Container>
          <SectionHeading eyebrow="Made for Indian classrooms" title="Learning that feels like play" align="center" />
          <RevealGroup className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {GALLERY.map((g) => (
              <RevealItem key={g.src} className="group relative aspect-[4/5] overflow-hidden rounded-2xl shadow-card ring-1 ring-border">
                <Image src={g.src} alt={g.alt} fill sizes="(min-width: 1024px) 280px, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
                <p className="absolute bottom-3 left-3 right-3 text-sm font-semibold text-white">{g.caption}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ── How it works ─────────────────────────────────────────────── */}
      <section className="section">
        <Container>
          <SectionHeading eyebrow="How it works" title="From first call to every classroom" description="A simple, low-risk path that starts small and grows with your school." align="center" />
          <RevealGroup className="relative mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div aria-hidden className="absolute left-[12%] right-[12%] top-[46px] hidden border-t border-dashed border-primary/30 lg:block" />
            {STEPS.map((s, i) => (
              <RevealItem key={s.title} className="surface-pop relative p-6">
                <span className="relative flex size-11 items-center justify-center rounded-xl bg-brand text-white shadow-glow">
                  <s.icon className="size-5" aria-hidden />
                  <span className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-success text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                </span>
                <h3 className="t-h3 mt-5">{s.title}</h3>
                <p className="t-small mt-1.5">{s.body}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      {/* ── Partner ──────────────────────────────────────────────────── */}
      <section id="partner" className="section scroll-mt-16 border-y border-border bg-surface-2/60">
        <Container className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16">
          <div className="flex flex-col gap-6">
            <SectionHeading
              eyebrow="Partner with us"
              title="Grow with Lucous"
              description="We work with organisations that share our belief that learning should feel like play. Tell us how you'd like to work together."
            />
            <ul className="grid gap-3 sm:grid-cols-2">
              {PARTNERS.map((p) => (
                <li key={p.title} className="flex gap-3 rounded-xl border border-border bg-surface p-3.5 shadow-soft">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <p.icon className="size-4" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{p.title}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">{p.body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <Reveal y={24} className="mx-auto w-full max-w-lg rounded-2xl border border-border bg-surface p-5 shadow-pop sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-lg bg-brand text-white">
                <Handshake className="size-4" aria-hidden />
              </span>
              <div>
                <h3 className="text-base font-semibold">Partnership enquiry</h3>
                <p className="text-xs text-muted">We reply within two working days.</p>
              </div>
            </div>
            <div className="mt-4">
              <InquiryForm kind="partner" />
            </div>
          </Reveal>
        </Container>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────────── */}
      <section id="faq" className="section scroll-mt-16">
        <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <SectionHeading eyebrow="FAQs" title="Questions schools ask" description="Can't find what you're looking for? Ask us during your demo." />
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

      {/* ── Demo ─────────────────────────────────────────────────────── */}
      <section id="demo" className="scroll-mt-16">
        <Container>
          <div className="relative isolate grid gap-10 overflow-hidden rounded-3xl bg-[#1C1917] p-6 text-white sm:p-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:p-12">
            <div aria-hidden className="absolute -left-24 -top-24 -z-10 size-80 rounded-full bg-[#EA580C] opacity-40 blur-3xl" />
            <div aria-hidden className="absolute -bottom-28 right-1/3 -z-10 size-72 rounded-full bg-[#16A34A] opacity-30 blur-3xl" />
            <div className="flex flex-col justify-center">
              <span className="t-eyebrow text-[#FDBA74]">Book a free demo</span>
              <h2 className="mt-3 text-[2rem] font-bold leading-[1.15] tracking-[-0.02em] text-white sm:text-[2.5rem]">Let&rsquo;s build curious, confident learners together.</h2>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/70">
                A 30-minute walkthrough of Lucous with your own classes in mind. We&rsquo;ll show the student, teacher and parent experience, and answer
                every question.
              </p>
              <ul className="mt-6 flex flex-col gap-3 text-sm text-white/85">
                {DEMO_POINTS.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-3">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
                      <Icon className="size-4 text-[#FDBA74]" aria-hidden />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mx-auto w-full max-w-lg rounded-2xl bg-surface p-5 text-text shadow-pop sm:p-6">
              <h3 className="text-base font-semibold">Request your demo</h3>
              <p className="text-xs text-muted">Fields marked * are required. No payment or commitment.</p>
              <div className="mt-4">
                <InquiryForm kind="demo" />
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
