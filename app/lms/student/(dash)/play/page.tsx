import type { Metadata } from "next";
import Link from "next/link";
import { Gamepad2, Lock, Sparkles, Trophy } from "lucide-react";
import { BUILTIN_DECKS } from "@/components/play/memory/decks";
import { PlayHub, type HubCard, type HubSection } from "@/components/play/hub";
import { Button } from "@/components/ui/button";
import { ACTIVITIES } from "@/lib/activities";
import { getActivity3D } from "@/lib/activities3d";
import { requirePageUser } from "@/lib/auth/session";
import { connectDB } from "@/lib/db";
import { levelFromXp } from "@/lib/levels";
import { pickGrade, studentGrades } from "@/lib/play/access";
import { PLAY_ITEMS, type PlayItem } from "@/lib/play/catalog";
import { ACT_PREFIX, gradeOfActivity, itemSuitsGrade, subjectOfActivity } from "@/lib/play/classes";
import { KIND_TOOL } from "@/lib/play/kinds";
import { artForEngine } from "@/lib/play/thumb-art";
import { cn, formatDate } from "@/lib/utils";
import { Creation, PlayState, User } from "@/models";

export const metadata: Metadata = { title: "Play Zone" };

type Props = { searchParams: Promise<{ class?: string }> };

export default async function PlayZonePage({ searchParams }: Props) {
  const user = await requirePageUser(["STUDENT"]);
  await connectDB();
  const [grades, profile] = await Promise.all([studentGrades(user.id), User.findById(user.id).select("xp").lean()]);
  const { level } = levelFromXp(profile?.xp ?? 0);
  const grade = pickGrade(grades, (await searchParams).class);

  if (!grade) return <Locked level={level} />;

  const [states, creations] = await Promise.all([
    PlayState.find({ user: user.id }).select("key best plays").lean(),
    Creation.find({ user: user.id, kind: { $ne: "deck" } }).sort({ updatedAt: -1 }).limit(8).select("kind title thumbnail updatedAt").lean(),
  ]);
  const byKey = new Map(states.map((s) => [s.key, s]));
  const q = `?class=${grade}`;

  const itemCard = (item: PlayItem, badge?: string): HubCard => ({
    key: item.key,
    href: `/lms/student/play/${item.key}${q}`,
    title: item.title,
    blurb: item.blurb,
    tags: item.tags,
    from: item.from,
    to: item.to,
    art: item.key,
    grade,
    badge,
    best: byKey.get(item.key)?.best ?? 0,
    plays: byKey.get(item.key)?.plays ?? 0,
    xp: item.xp,
  });

  const courseActs = ACTIVITIES.filter((a) => gradeOfActivity(a.key) === grade);
  const actCard = (a: (typeof courseActs)[number]): HubCard => {
    const subject = subjectOfActivity(a.key);
    const engine = getActivity3D(a.key)?.engine ?? "";
    const k = ACT_PREFIX + a.key;
    return {
      key: k,
      href: `/lms/student/play/act/${a.key}${q}`,
      title: a.title,
      blurb: a.blurb,
      tags: [subject.label, ...a.topics.slice(0, 1)],
      from: subject.from,
      to: subject.to,
      art: artForEngine(engine, a.kind, subject.label, a.key),
      grade,
      subject: subject.label,
      badge: a.kind === "game" ? "Game" : "Simulation",
      best: byKey.get(k)?.best ?? 0,
      plays: byKey.get(k)?.plays ?? 0,
      xp: a.kind === "game" ? 15 : 10,
    };
  };

  const suits = (i: PlayItem) => itemSuitsGrade(i.key, grade);
  const deckCount = BUILTIN_DECKS.filter((d) => !d.grades || (grade >= d.grades[0] && grade <= d.grades[1])).length;
  const sections: HubSection[] = [
    { key: "adventure", title: "Adventures", description: `Story games with Class ${grade} questions. Every right answer powers your hero.`, big: true, cards: PLAY_ITEMS.filter((i) => i.section === "adventure").map((i) => itemCard(i, "Adventure")) },
    { key: "games", title: `Class ${grade} games`, description: "Quick games on your class topics.", cards: courseActs.filter((a) => a.kind === "game").map(actCard) },
    {
      key: "labs",
      title: "Labs & simulations",
      description: "Experiment, change variables and see what happens.",
      cards: [...PLAY_ITEMS.filter((i) => i.section === "lab" && suits(i)).map((i) => itemCard(i, "Virtual lab")), ...courseActs.filter((a) => a.kind === "simulation").map(actCard)],
    },
    { key: "memory", title: "Flashcards & memory", description: `${deckCount} Class ${grade} decks, plus decks you make yourself.`, cards: PLAY_ITEMS.filter((i) => i.section === "memory" && suits(i)).map((i) => itemCard(i)) },
    { key: "create", title: "Create & build", description: "Draw, write, design, present and code what you've learned.", cards: PLAY_ITEMS.filter((i) => i.section === "create" && suits(i)).map((i) => itemCard(i)) },
  ].filter((s) => s.cards.length);
  const total = sections.reduce((n, s) => n + s.cards.length, 0);
  const tried = sections.flatMap((s) => s.cards).filter((c) => c.plays > 0).length;

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="play-root relative mb-6 animate-fade-up overflow-hidden rounded-3xl bg-[#0B1020] px-5 py-7 text-white shadow-lift sm:px-8 sm:py-8">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-10 -top-16 size-72 rounded-full bg-violet-600/40 blur-3xl" />
          <div className="absolute -bottom-24 right-10 size-80 rounded-full bg-emerald-500/25 blur-3xl" />
          <div className="absolute right-1/3 top-6 size-40 rounded-full bg-sky-500/25 blur-3xl" />
          {Array.from({ length: 24 }).map((_, i) => (
            <span key={i} className="absolute size-1 rounded-full bg-white/60" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%`, opacity: 0.3 + ((i * 7) % 10) / 15 }} />
          ))}
        </div>
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-200">
              <Sparkles className="size-3.5" /> Play Zone · Class {grade}
            </p>
            <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{total} activities for Class {grade}</h1>
            <p className="mt-2 text-sm text-white/70 sm:text-base">Adventures, games, labs, flashcards and creative tools made for your class. Every right answer earns XP.</p>
          </div>
          <dl className="grid shrink-0 grid-cols-3 gap-2 sm:gap-3">
            {[
              { label: "Level", value: level, icon: Trophy },
              { label: "Played", value: `${tried}/${total}`, icon: Gamepad2 },
              { label: "Classes", value: grades.length, icon: Sparkles },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="rounded-2xl bg-white/10 px-3 py-2.5 text-center ring-1 ring-white/10 backdrop-blur sm:px-4">
                <Icon className="mx-auto size-4 text-amber-300" aria-hidden />
                <dd className="mt-1 text-xl font-bold tabular-nums">{value}</dd>
                <dt className="text-[11px] text-white/60">{label}</dt>
              </div>
            ))}
          </dl>
        </div>
        {grades.length > 1 && (
          <nav className="relative mt-6 flex flex-wrap gap-2" aria-label="Your classes">
            {grades.map((g) => (
              <Link key={g} href={`/lms/student/play?class=${g}`} aria-current={g === grade ? "page" : undefined} className={cn("rounded-full px-4 py-1.5 text-sm font-bold transition", g === grade ? "bg-white text-slate-900" : "bg-white/10 text-white hover:bg-white/20")}>
                Class {g}
              </Link>
            ))}
          </nav>
        )}
      </section>

      <PlayHub sections={sections} />

      {/* ── Recent creations ─────────────────────────────────────── */}
      {creations.length > 0 && (
        <section className="mb-6" aria-labelledby="play-gallery">
          <h2 id="play-gallery" className="mb-4 text-xl font-bold tracking-tight">
            My recent creations
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {creations.map((c) => {
              const tool = KIND_TOOL[c.kind];
              return (
                <Link key={String(c._id)} href={`/lms/student/play/${tool.tool}${q}&id=${String(c._id)}`} className="group overflow-hidden rounded-2xl border border-border bg-surface shadow-card transition hover:-translate-y-0.5 hover:shadow-lift">
                  <div className="aspect-[4/3] bg-surface-2">
                    {c.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.thumbnail} alt="" className="size-full object-cover" />
                    ) : (
                      <div className="flex size-full items-center justify-center text-sm text-muted">{tool.label}</div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="truncate text-sm font-semibold">{c.title}</p>
                    <p className="text-xs text-muted">
                      {tool.label} · {formatDate(c.updatedAt)}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}

/** Shown to students who aren't enrolled in any class course yet. */
function Locked({ level }: { level: number }) {
  return (
    <section className="play-root relative overflow-hidden rounded-3xl bg-[#0B1020] px-6 py-14 text-center text-white shadow-lift">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/4 top-0 size-72 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 size-72 rounded-full bg-emerald-500/20 blur-3xl" />
      </div>
      <div className="relative mx-auto max-w-lg">
        <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
          <Lock className="size-7 text-amber-300" />
        </span>
        <h1 className="mt-5 text-3xl font-bold">Your Play Zone is waiting</h1>
        <p className="mt-2 text-white/70">Enrol in a class course (Class 1 to Class 10) to unlock that class&apos;s adventures, games, labs, flashcards and creative tools.</p>
        <p className="mt-1 text-sm text-white/50">You&apos;re level {level}. Keep learning to level up!</p>
        <Button asChild size="lg" variant="gradient" className="mt-6">
          <Link href="/courses">Browse class courses</Link>
        </Button>
      </div>
    </section>
  );
}
