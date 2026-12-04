import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardCheck, FlaskConical, Gamepad2, HeartHandshake, ListChecks, PlayCircle, ShieldCheck, Sparkles, Star, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Container } from "@/components/ui/misc";
import { Reveal } from "@/components/ui/motion";
import { Progress } from "@/components/ui/progress";

/** Home hero: copy on the left, a live-looking product preview with a progress bar on the right. */
export function HomeHero() {
  return (
    <section className="relative isolate -mt-16 overflow-hidden pt-16">
      <GlowBlobs />
      <div aria-hidden className="absolute inset-0 -z-10 bg-dots opacity-50 [mask-image:radial-gradient(ellipse_at_top,#000_25%,transparent_70%)]" />
      <Container className="grid items-center gap-10 py-10 sm:gap-14 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-24">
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
  );
}
