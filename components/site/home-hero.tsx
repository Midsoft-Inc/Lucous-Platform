import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChartColumnIncreasing, MessageCircle, CirclePlay, Presentation, UsersRound, type LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/misc";
import { Reveal } from "@/components/ui/motion";
import { GoldenButterfly } from "./golden-butterfly";

const FEATURES: { icon: LucideIcon; color: string; top: string; bottom: string }[] = [
  { icon: CirclePlay, color: "text-[#22C55E]", top: "Instant", bottom: "access" },
  { icon: ChartColumnIncreasing, color: "text-[#FACC15]", top: "Performance", bottom: "Dashboard" },
  { icon: UsersRound, color: "text-[#22C55E]", top: "Parent", bottom: "Dashboard" },
  { icon: Presentation, color: "text-[#FACC15]", top: "Ask Teacher", bottom: "feature" },
];

/**
 * Home hero banner: copy on a deep teal-to-green background on the left, a
 * schoolgirl looking up on the right, and golden butterflies drifting slowly in
 * the space she is looking at. The photo box keeps the photo's aspect ratio so
 * the flight zones (in % of the photo) always match her gaze.
 */
export function HomeHero() {
  return (
    <section className="relative isolate overflow-hidden bg-[linear-gradient(100deg,#082A3D_0%,#0A3843_38%,#0E4A3E_68%,#17592F_100%)] text-white">
      <div className="relative aspect-[912/806] w-full lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-[912/806] lg:h-full lg:w-auto">
        <Image
          src="/images/hero/girl-ponytail.webp"
          alt="A smiling schoolgirl holding her books, looking up at golden butterflies"
          fill
          priority
          sizes="(min-width: 1024px) 60vw, 100vw"
          className="object-cover [mask-image:linear-gradient(to_bottom,#000_72%,transparent_100%)] lg:[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.55)_16%,#000_38%)]"
        />
        <GoldenButterfly zone={{ x: 12, y: 14, w: 20, h: 14 }} size="clamp(44px, 10cqw, 96px)" seed={0} sparkleEvery={260} />
        <GoldenButterfly zone={{ x: 11, y: 32, w: 13, h: 10 }} size="clamp(32px, 6.5cqw, 64px)" speed={0.85} seed={1} sparkleEvery={380} />
        <GoldenButterfly zone={{ x: 32, y: 9, w: 10, h: 7 }} size="clamp(26px, 5cqw, 50px)" speed={0.9} seed={2} sparkleEvery={0} />
      </div>

      <Container className="relative z-10 flex min-h-0 items-center lg:min-h-[600px] xl:min-h-[660px]">
        <div className="max-w-[700px] pb-12 pt-2 sm:pb-14 lg:-ml-8 lg:max-w-[560px] lg:py-20 xl:-ml-14 xl:max-w-[700px]">
          <Reveal>
            <p className="flex items-center gap-4 whitespace-nowrap text-xs font-semibold uppercase tracking-[0.12em] text-[#22C55E] sm:text-[13px]">
              Learning by Playing
              <span aria-hidden className="h-px w-10 shrink bg-gradient-to-r from-[#22C55E] to-transparent sm:w-64" />
            </p>
          </Reveal>
          <Reveal delay={0.06}>
            <h1 className="mt-4 text-[2.4rem] font-bold leading-[1.08] tracking-[-0.02em] text-white sm:text-[3.2rem] lg:text-[3.1rem] xl:text-[3.8rem]">
              Learning that <br className="hidden sm:block" />
              feels like{" "}
              <span className="relative inline-block text-[#FACC15]">
                play
                <svg aria-hidden viewBox="0 0 240 26" className="absolute -bottom-3 left-[2%] w-[96%] sm:-bottom-4" preserveAspectRatio="none">
                  <path d="M4 20 C70 4 160 2 236 12" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" fill="none" />
                </svg>
              </span>
            </h1>
          </Reveal>
          <br />
          <Reveal delay={0.12}>
            <p className="mt-6 max-w-[580px] text-base leading-relaxed text-white/90 sm:text-[17px] xl:text-[19px]">
              Videos, simulations, games, quizzes and worksheets in one guided path. Children understand first, practise by playing, and parents see every step of progress.
            </p>
          </Reveal>
          <br />
          <Reveal delay={0.18} className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/courses"
              className="group inline-flex h-12 items-center gap-2.5 rounded-full bg-[#1DB46A] px-7 text-[15px] font-semibold text-white shadow-[0_12px_30px_-12px_rgba(29,180,106,0.9)] transition-colors hover:bg-[#19A05E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:h-14 sm:px-8 sm:text-base"
            >
              Explore Gamified Learning
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
            <Link
              href="/contact"
              className="inline-flex h-12 items-center gap-2 rounded-full border-2 border-white/70 px-7 text-[15px] font-semibold text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:h-14 sm:px-7 sm:text-base"
            >
              <MessageCircle className="size-4" aria-hidden /> Contact Us
            </Link>
          </Reveal>
          <br />
          <Reveal delay={0.24}>
            <ul className="mt-8 grid w-max max-w-full grid-cols-2 gap-x-4 gap-y-4 text-sm leading-tight text-white/95 sm:max-w-none sm:flex sm:flex-nowrap sm:items-center sm:gap-0 xl:text-[15px]">
              {FEATURES.map(({ icon: Icon, color, top, bottom }, i) => (
                <li key={top} className={`flex shrink-0 items-center gap-2.5 ${i === 0 ? "sm:pr-4 xl:pr-5" : "sm:border-l sm:border-white/30 sm:px-4 xl:px-5"}`}>
                  <Icon className={`size-8 shrink-0 ${color}`} strokeWidth={1.6} aria-hidden />
                  <span>
                    {top}
                    <br />
                    {bottom}
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}