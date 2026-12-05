import Image from "next/image";
import Link from "next/link";
import { ArrowRight, HeartHandshake, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Container } from "@/components/ui/misc";
import { Reveal } from "@/components/ui/motion";

/** Home hero: copy on the left, a photo of a learner at her laptop on the right. */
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

        {/* Photo: a learner at her laptop, with soft brand shapes behind */}
        <Reveal delay={0.15} y={24} className="relative mx-auto w-full max-w-[540px]">
          <div aria-hidden className="absolute -right-3 -top-3 h-[78%] w-[70%] rotate-6 rounded-[2rem] bg-primary-soft sm:-right-5 sm:-top-5" />
          <div aria-hidden className="absolute -bottom-3 -left-3 size-28 rounded-full bg-success-soft sm:-bottom-6 sm:-left-6 sm:size-40" />
          <div className="relative aspect-[6/5] overflow-hidden rounded-[2rem] border-4 border-surface bg-surface-2 shadow-pop">
            <Image
              src="/images/hero-student.avif"
              alt="A smiling girl learning on her laptop at home"
              fill
              priority
              sizes="(min-width: 1024px) 540px, 92vw"
              className="object-cover object-[85%_center]"
            />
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
