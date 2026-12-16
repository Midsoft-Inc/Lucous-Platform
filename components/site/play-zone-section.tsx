import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Award, Brain, CheckCircle2, FlaskConical, Lock, Palette, ShieldCheck, Swords, Trophy, Volume2, type LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/misc";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/motion";
import { playZoneStats } from "@/lib/play/stats";
import { cn } from "@/lib/utils";

type Media = { kind: "image"; src: string; alt: string } | { kind: "video"; src: string; poster: string; alt: string };
type Row = {
  icon: LucideIcon;
  eyebrow: string;
  title: React.ReactNode;
  body: string;
  points: string[];
  hero: Media;
  windows: { src: string; alt: string; w: number; h: number }[];
};

const ROWS: Row[] = [
  {
    icon: Swords,
    eyebrow: "Adventures",
    title: (
      <>
        Every right answer <span className="text-[#FACC15]">casts a spell</span>
      </>
    ),
    body: "In Lucous Realms, children create a hero, explore six magical islands and battle creatures. Every spell is powered by a question from their own class. They can also build a floating village in Sky Island or race comets through answer gates.",
    points: ["Hero creator, pets and a wizard shop", "Questions matched to the child's class", "Boss battles, quests and levels"],
    hero: { kind: "image", src: "/images/play/ui-realms.webp", alt: "A Lucous Realms battle: the hero faces a wild creature" },
    windows: [
      { src: "/images/play/ui-island.webp", alt: "Sky Island Builder village", w: 1012, h: 698 },
      { src: "/images/play/ui-racer.webp", alt: "Comet Racer answer gates", w: 1100, h: 570 },
    ],
  },
  {
    icon: FlaskConical,
    eyebrow: "Virtual labs & simulations",
    title: (
      <>
        Real experiments, <span className="text-[#4ADE80]">zero mess</span>
      </>
    ),
    body: "Children build circuits, test acids and bases, swing pendulums and grow plants under coloured light. They predict first, change one variable at a time, record readings and see the graph draw itself.",
    points: ["Hundreds of maths and science simulations", "Predict, test, record and plot", "Goals in every lab, with the theory explained"],
    hero: { kind: "video", src: "/images/play/lab-loop.mp4", poster: "/images/play/lab-poster.jpg", alt: "Children doing a science experiment with test tubes" },
    windows: [
      { src: "/images/play/ui-circuit.webp", alt: "Circuit Lab with glowing bulbs and an ammeter", w: 1100, h: 519 },
      { src: "/images/play/ui-plant.webp", alt: "Plant Growth lab with light, water and a growth graph", w: 1100, h: 519 },
    ],
  },
  {
    icon: Brain,
    eyebrow: "Flashcards & memory",
    title: (
      <>
        Revision that <span className="text-[#FB923C]">actually sticks</span>
      </>
    ),
    body: "Spaced-repetition flashcards bring back exactly what each child forgets. Memory match, word matching and a 60-second recall blitz with streak multipliers turn revision into a game they want to replay.",
    points: ["Class-wise decks for Class 1 to Class 10", "Children make their own decks from notes", "Streaks, combos and personal bests"],
    hero: { kind: "image", src: "/images/people/girl-laptop.webp", alt: "A girl revising on her laptop" },
    windows: [
      { src: "/images/play/ui-flashcards.webp", alt: "A flashcard with spaced-repetition boxes", w: 806, h: 682 },
      { src: "/images/play/ui-quick-recall.webp", alt: "Quick Recall with a streak multiplier", w: 726, h: 682 },
    ],
  },
  {
    icon: Palette,
    eyebrow: "Create & build",
    title: (
      <>
        From learners <span className="text-[#F472B6]">to makers</span>
      </>
    ),
    body: "Children show what they've learned by making things: comics, illustrated storybooks, paintings, mind maps and presentations. Code Lab teaches logic by guiding a robot with blocks, and Atom Builder brings chemistry to life.",
    points: ["Saved to their own gallery", "Present full screen or download as images", "Coding missions that teach real logic"],
    hero: { kind: "image", src: "/images/people/boy-laptop.webp", alt: "A boy creating a project on his laptop" },
    windows: [
      { src: "/images/play/ui-comic.webp", alt: "Comic Creator with characters and speech bubbles", w: 1100, h: 568 },
      { src: "/images/play/ui-code.webp", alt: "Code Lab block coding with a robot", w: 1100, h: 568 },
    ],
  },
];

/** A floating "app window" showing a real Play Zone screen. */
function Window({ src, alt, w, h, className }: { src: string; alt: string; w: number; h: number; className?: string }) {
  return (
    <div className={cn("absolute overflow-hidden rounded-2xl border-[5px] border-white bg-white shadow-[0_30px_60px_-15px_rgba(0,0,0,0.55)]", className)}>
      <div className="flex items-center gap-1 bg-[#F1F5F9] px-2.5 py-1.5" aria-hidden>
        <span className="size-2 rounded-full bg-[#F87171]" />
        <span className="size-2 rounded-full bg-[#FBBF24]" />
        <span className="size-2 rounded-full bg-[#34D399]" />
      </div>
      <Image src={src} alt={alt} width={w} height={h} sizes="(min-width: 1024px) 340px, 55vw" className="block h-auto w-full" />
    </div>
  );
}

function Showcase({ row, reverse }: { row: Row; reverse: boolean }) {
  return (
    <div className={cn("grid items-center gap-10 lg:grid-cols-2 lg:gap-16", reverse && "lg:[&>*:first-child]:order-2")}>
      {/* Media composition */}
      <Reveal className="relative pb-16 pr-6 sm:pb-20 sm:pr-10">
        <div className="relative aspect-[16/10] overflow-hidden rounded-[28px] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)] ring-1 ring-white/10">
          {row.hero.kind === "video" ? (
            <video className="absolute inset-0 size-full object-cover" src={row.hero.src} poster={row.hero.poster} autoPlay muted loop playsInline preload="metadata" aria-label={row.hero.alt} />
          ) : (
            <Image src={row.hero.src} alt={row.hero.alt} fill sizes="(min-width: 1024px) 560px, 92vw" className="object-cover" />
          )}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
        </div>
        <Window {...row.windows[0]} className="-bottom-2 right-0 w-[56%] rotate-[2deg] motion-safe:animate-float sm:w-[52%]" />
        <Window {...row.windows[1]} className="-bottom-8 left-[8%] hidden w-[40%] -rotate-[3deg] motion-safe:animate-[float_7s_ease-in-out_infinite_1s] sm:block" />
      </Reveal>

      {/* Copy */}
      <Reveal delay={0.08}>
        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#FB923C]">
          <span className="h-px w-6 bg-[#FB923C]" aria-hidden />
          <row.icon className="size-4" aria-hidden /> {row.eyebrow}
        </span>
        <h3 className="mt-4 text-[1.75rem] font-bold leading-[1.15] tracking-[-0.02em] text-white sm:text-[2.35rem]">{row.title}</h3>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">{row.body}</p>
        <ul className="mt-6 grid gap-3 text-sm text-white/90 sm:text-[15px]">
          {row.points.map((p) => (
            <li key={p} className="flex items-center gap-2.5">
              <CheckCircle2 className="size-5 shrink-0 text-[#4ADE80]" aria-hidden /> {p}
            </li>
          ))}
        </ul>
      </Reveal>
    </div>
  );
}

/** Homepage showcase for the Play Zone. */
export function PlayZoneSection() {
  const s = playZoneStats();
  const stats = [
    { value: `${s.totalClasswise}+`, label: "Class-wise activities" },
    { value: `${s.games}+`, label: "Learning games" },
    { value: `${s.simulations + s.labs}+`, label: "Labs & simulations" },
    { value: `${s.decks}`, label: "Flashcard decks" },
  ];

  return (
    <section id="play-zone" aria-labelledby="play-zone-heading" className="play-root section relative isolate scroll-mt-16 overflow-hidden bg-[linear-gradient(110deg,#082A3D_0%,#0A3843_45%,#0E4A3E_100%)] text-white">
      <div aria-hidden className="absolute -right-24 -top-24 -z-10 size-[28rem] rounded-full bg-[#F97316] opacity-20 blur-3xl" />
      <div aria-hidden className="absolute -bottom-32 -left-20 -z-10 size-[28rem] rounded-full bg-[#22C55E] opacity-20 blur-3xl" />
      <div aria-hidden className="absolute left-1/2 top-1/2 -z-10 size-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0EA5E9] opacity-10 blur-3xl" />

      <Container>
        {/* Intro */}
        <Reveal className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#FB923C]">
            <span className="h-px w-6 bg-[#FB923C]" aria-hidden />
            The Lucous Play Zone
            <span className="h-px w-6 bg-[#FB923C]" aria-hidden />
          </span>
          <h2 id="play-zone-heading" className="mt-4 text-[2rem] font-bold leading-[1.12] tracking-[-0.02em] text-white sm:text-[3rem]">
            Learning made fun, <span className="text-[#FACC15]">in more ways than one</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
            Every student gets a Play Zone built for their class: adventures, games, virtual labs, flashcards and creative studios that follow the school syllabus. Children play because it&apos;s fun. They learn because every move needs a right answer.
          </p>
        </Reveal>

        <RevealGroup className="mx-auto mt-10 grid max-w-4xl grid-cols-2 overflow-hidden rounded-3xl bg-white/[0.06] ring-1 ring-white/10 backdrop-blur sm:grid-cols-4">
          {stats.map((st, i) => (
            <RevealItem key={st.label} className={cn("px-4 py-6 text-center", i > 0 && "sm:border-l sm:border-white/10", i % 2 === 1 && "border-l border-white/10 sm:border-l", i > 1 && "border-t border-white/10 sm:border-t-0")}>
              <p className="text-3xl font-extrabold tabular-nums text-white sm:text-4xl">{st.value}</p>
              <p className="mt-1 text-xs font-medium text-white/65 sm:text-sm">{st.label}</p>
            </RevealItem>
          ))}
        </RevealGroup>

        {/* Feature rows */}
        <div className="mt-16 flex flex-col gap-20 sm:mt-24 sm:gap-28">
          {ROWS.map((row, i) => (
            <Showcase key={row.eyebrow} row={row} reverse={i % 2 === 1} />
          ))}
        </div>

        {/* Class-wise strip */}
        <Reveal className="mt-20 overflow-hidden rounded-[28px] bg-white/[0.06] ring-1 ring-white/10 backdrop-blur sm:mt-28">
          <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
            <div className="relative min-h-[240px]">
              <Image src="/images/play/kids-microscope.webp" alt="Indian schoolchildren using microscopes in class" fill sizes="(min-width: 1024px) 520px, 100vw" className="object-cover" />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-transparent to-[#0A3843]/40" />
            </div>
            <div className="p-6 sm:p-10">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#4ADE80]">
                <span className="h-px w-6 bg-[#4ADE80]" aria-hidden />
                Class-wise, always
              </span>
              <h3 className="mt-3 text-2xl font-bold leading-tight text-white sm:text-3xl">Right level. Right topics. Every class.</h3>
              <p className="mt-2 text-white/75">Enrol in a class course and that class&apos;s Play Zone unlocks, with activities on its chapters and questions at its level.</p>
              <ul className="mt-6 grid grid-cols-5 gap-2">
                {s.perClass.map((c) => (
                  <li key={c.grade} className="rounded-2xl bg-[#082A3D]/70 px-1 py-3 text-center ring-1 ring-white/10">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-white/50">Class</p>
                    <p className="text-xl font-extrabold leading-tight sm:text-2xl">{c.grade}</p>
                    <p className="mt-0.5 text-[10px] font-semibold text-[#FACC15] sm:text-[11px]">{c.total} activities</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>

        {/* Trust row */}
        <RevealGroup className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Trophy, title: "XP, levels and badges", body: "Every right answer counts towards the child's level." },
            { icon: Award, title: "Verified certificates", body: "Pass a course's final test to earn a certificate." },
            { icon: Volume2, title: "Read-aloud questions", body: "Young learners can listen to every question." },
            { icon: ShieldCheck, title: "Safe and ad-free", body: "No ads, no chat with strangers, fair daily limits." },
          ].map((f) => (
            <RevealItem key={f.title} className="flex gap-3 rounded-2xl bg-white/[0.05] p-4 ring-1 ring-white/10">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                <f.icon className="size-4 text-[#FACC15]" aria-hidden />
              </span>
              <div>
                <p className="font-semibold text-white">{f.title}</p>
                <p className="mt-0.5 text-sm text-white/65">{f.body}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>

        <div className="mt-12 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/courses"
            className="group inline-flex h-12 items-center gap-2 rounded-full bg-[#EA580C] px-7 text-sm font-semibold text-white shadow-[0_10px_26px_-10px_rgba(234,88,12,0.9)] transition-colors hover:bg-[#C2410C] sm:text-base"
          >
            Explore gamified courses <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <Link href="/lms/login" className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 px-7 text-sm font-semibold text-white transition-colors hover:bg-white/10 sm:text-base">
            <Lock className="size-4" aria-hidden /> Student sign in
          </Link>
        </div>
      </Container>
    </section>
  );
}
