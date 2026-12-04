"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, BookOpenCheck, CheckCircle2, ClipboardCheck, FileQuestion, Gamepad2, Target } from "lucide-react";
import type { Performance } from "@/services/performance";
import { ChartCard, pct, SimpleBars, TrendArea } from "@/components/charts/charts";
import { Badge } from "@/components/ui/badge";
import { BadgeMedal, LevelRing, StreakFlame, XpBar } from "@/components/ui/gamification";
import { EmptyState, StatCard } from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";

type Props = {
  data: Performance;
  /** Where "Revise now" links go; omit for read-only viewers. */
  reviseHref?: (courseId: string, lessonId: string) => string;
  showGamification?: boolean;
};

const scoreTone = (v: number | null, threshold: number) =>
  v == null ? "text-muted" : v < threshold ? "text-danger" : v >= 85 ? "text-success" : "text-text";

export function PerformanceView({ data, reviseHref, showGamification = true }: Props) {
  const { totals, threshold } = data;

  if (data.courses.length === 0) {
    return <EmptyState icon={<Target />} title="No performance data yet" description="Scores appear once games are played and assignments are graded." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5 [&>*:first-child]:col-span-2 sm:[&>*:first-child]:col-span-1">
        <StatCard label="Average score" value={totals.averageScore != null ? pct(totals.averageScore) : "—"} icon={<Target />} hint="Tests, games and graded work" />
        <StatCard label="Lessons completed" value={totals.lessonsCompleted} icon={<BookOpenCheck />} />
        <StatCard label="Tests taken" value={totals.testsTaken} icon={<FileQuestion />} />
        <StatCard label="Games played" value={totals.gamesPlayed} icon={<Gamepad2 />} />
        <StatCard label="Assignments graded" value={totals.assignmentsGraded} icon={<ClipboardCheck />} />
      </div>

      {showGamification && (
        <section aria-labelledby="perf-gam" className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
          <h2 id="perf-gam" className="sr-only">Level, streak and badges</h2>
          <div className="grid gap-6 sm:grid-cols-[auto_1fr_auto] sm:items-center">
            <LevelRing xp={totals.xp} />
            <div>
              <XpBar xp={totals.xp} />
              <p className="mt-2 text-xs text-muted">
                {totals.xp.toLocaleString("en-IN")} XP total · longest streak {totals.longestStreak} day{totals.longestStreak === 1 ? "" : "s"}
              </p>
            </div>
            <StreakFlame days={totals.streak} />
          </div>
          <div className="mt-8 grid grid-cols-3 gap-6 sm:grid-cols-5 lg:grid-cols-9">
            {data.badges.map((b) => (
              <BadgeMedal key={b.key} name={b.name} description={b.description} earned={b.earned} />
            ))}
          </div>
        </section>
      )}

      {/* Weak topics */}
      <section aria-labelledby="weak" className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="weak" className="t-section">Weak topics</h2>
          <p className="text-sm text-muted">Topics averaging below {threshold}%</p>
        </div>
        {data.weakTopics.length === 0 ? (
          <p className="mt-4 flex items-center gap-2 text-sm text-success">
            <CheckCircle2 className="size-4" aria-hidden /> No weak topics right now — great work!
          </p>
        ) : (
          <ol className="mt-4 flex flex-col divide-y divide-border">
            {data.weakTopics.map((t, i) => (
              <li key={`${t.courseId}-${t.topic}`} className="flex flex-wrap items-center gap-3 py-3">
                <span className="w-6 text-sm tabular-nums text-muted">{i + 1}</span>
                <AlertTriangle className="size-4 text-danger" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{t.topic}</p>
                  <p className="text-xs text-muted">
                    {t.courseTitle} · {t.samples} score{t.samples === 1 ? "" : "s"}
                  </p>
                </div>
                <Badge variant="danger">Avg {pct(t.average)}</Badge>
                {reviseHref && (
                  <Link href={reviseHref(t.courseId, t.reviseLessonId)} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                    Revise now <ArrowRight className="size-4" aria-hidden />
                  </Link>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Average score over time"
          description="Weekly average across tests, games and graded work"
          data={data.timeline.map((w) => ({ label: w.label, value: w.average }))}
          format={pct}
          valueLabel="Average"
          empty="Take a test, play a game or get work graded to see your trend."
        >
          <TrendArea data={data.timeline.map((w) => ({ label: w.label, value: w.average }))} format={pct} valueLabel="Average" domain={[0, 100]} />
        </ChartCard>
        <ChartCard
          title="Lessons completed per week"
          data={data.timeline.map((w) => ({ label: w.label, value: w.completed }))}
          valueLabel="Lessons"
        >
          <SimpleBars data={data.timeline.map((w) => ({ label: w.label, value: w.completed }))} valueLabel="Lessons" series={2} />
        </ChartCard>
        <ChartCard
          title="Score by topic"
          description={`Dashed line marks the ${threshold}% weak-topic threshold`}
          data={data.topics.map((t) => ({ label: t.topic, value: t.average, hint: t.courseTitle }))}
          format={pct}
          valueLabel="Average"
          empty="Topic scores appear after tests, games and graded assignments."
        >
          <SimpleBars
            horizontal
            data={[...data.topics].sort((a, b) => b.average - a.average).map((t) => ({ label: t.topic, value: t.average, hint: t.courseTitle }))}
            format={pct}
            valueLabel="Average"
            domain={[0, 100]}
            reference={{ value: threshold, label: `${threshold}%` }}
          />
        </ChartCard>
        <ChartCard
          title="Course completion"
          data={data.courses.map((c) => ({ label: c.title, value: c.progressPercent }))}
          format={pct}
          valueLabel="Complete"
        >
          <SimpleBars horizontal series={2} data={data.courses.map((c) => ({ label: c.title, value: c.progressPercent }))} format={pct} valueLabel="Complete" domain={[0, 100]} />
        </ChartCard>
      </div>

      {/* Breakdown: course → level → lesson */}
      <section aria-labelledby="breakdown" className="flex flex-col gap-4">
        <h2 id="breakdown" className="t-section">Breakdown</h2>
        {data.courses.map((c) => (
          <details key={c.courseId} className="group rounded-2xl border border-border bg-surface shadow-soft" open={data.courses.length === 1}>
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-4 p-5 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1 font-medium">{c.title}</span>
              <span className={`text-sm tabular-nums ${scoreTone(c.average, threshold)}`}>Avg {c.average != null ? pct(c.average) : "—"}</span>
              <span className="flex w-40 items-center gap-2">
                <Progress value={c.progressPercent} size="sm" />
                <span className="w-9 text-right text-xs tabular-nums text-muted">{c.progressPercent}%</span>
              </span>
            </summary>
            <div className="border-t border-border px-5 py-3">
              {c.modules.map((m) => (
                <div key={m.id} className="py-3">
                  <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium">{m.title}</p>
                    <p className="text-xs text-muted">
                      {m.completion}% complete · avg <span className={scoreTone(m.average, threshold)}>{m.average != null ? pct(m.average) : "—"}</span>
                    </p>
                  </div>
                  <ul className="flex flex-col">
                    {m.lessons.map((l) => (
                      <li key={l.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-text/[0.03]">
                        {l.completed ? <CheckCircle2 className="size-4 text-success" aria-label="Completed" /> : <span className="size-4 rounded-full border border-border" aria-label="Not completed" />}
                        <span className="min-w-0 flex-1 truncate">{l.title}</span>
                        {l.topics.slice(0, 2).map((t) => (
                          <Badge key={t} variant="outline" className="hidden sm:inline-flex">
                            {t}
                          </Badge>
                        ))}
                        <span className={`w-12 text-right tabular-nums ${scoreTone(l.score, threshold)}`}>{l.score != null ? pct(l.score) : "—"}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </details>
        ))}
      </section>
    </div>
  );
}
