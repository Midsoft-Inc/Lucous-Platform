"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import confetti from "canvas-confetti";
import { ArrowRight, Check, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlowBlobs } from "@/components/ui/glow-blobs";

type Props = { courseTitle: string; maskedEmail: string; newAccount: boolean; fulfilled: boolean };

const REDIRECT_SECONDS = 5;
const BRAND_COLORS = ["#6D28D9", "#7C3AED", "#8B5CF6", "#C084FC", "#0891B2"];

export function PurchaseSuccess({ courseTitle, maskedEmail, newAccount, fulfilled }: Props) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS);

  // Confetti burst (skipped for reduced-motion users).
  useEffect(() => {
    if (reduce) return;
    const end = Date.now() + 900;
    let frame = 0;
    const tick = () => {
      confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors: BRAND_COLORS, disableForReducedMotion: true });
      confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors: BRAND_COLORS, disableForReducedMotion: true });
      if (Date.now() < end) frame = requestAnimationFrame(tick);
    };
    confetti({ particleCount: 90, spread: 80, origin: { y: 0.55 }, colors: BRAND_COLORS, disableForReducedMotion: true });
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      confetti.reset();
    };
  }, [reduce]);

  // 5-second countdown, then redirect to login.
  useEffect(() => {
    if (seconds <= 0) {
      router.push("/lms/login");
      return;
    }
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds, router]);

  return (
    <section className="relative isolate -mt-[72px] flex min-h-[80dvh] items-center overflow-hidden pt-[72px]">
      <GlowBlobs />
      <div className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-16 text-center">
        <motion.div
          initial={reduce ? false : { scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="flex size-20 items-center justify-center rounded-full bg-brand p-[3px] shadow-lift"
        >
          <div className="flex size-full items-center justify-center rounded-full bg-surface">
            <svg viewBox="0 0 24 24" className="size-9 text-success" aria-hidden>
              <path
                d="M5 12.5l4.5 4.5L19 7.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={24}
                className="animate-draw"
              />
            </svg>
          </div>
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
        >
          <h1 className="mt-8 font-serif text-5xl tracking-tight sm:text-6xl">Purchase successful 🎉</h1>
          <p className="mt-4 text-lg text-muted">
            You&rsquo;re enrolled in <span className="font-medium text-text">{courseTitle}</span>.
          </p>
        </motion.div>

        <div className="mt-8 w-full rounded-2xl border border-border bg-surface p-5 text-left text-sm shadow-soft">
          <p className="flex items-start gap-3">
            <Mail className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
            <span>
              {newAccount ? (
                <>
                  We&rsquo;ve created your Lucous account. Your login details and Learner ID are on their way to{" "}
                  <strong>{maskedEmail}</strong>.
                </>
              ) : (
                <>
                  The course has been added to your account (<strong>{maskedEmail}</strong>). Sign in with your usual password.
                </>
              )}
            </span>
          </p>
          <p className="mt-3 flex items-start gap-3 text-muted">
            <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            {fulfilled ? "A payment receipt has been emailed to you too." : "We're finishing your setup — the email may take a minute."}
          </p>
        </div>

        <Button asChild size="lg" className="mt-8">
          <Link href="/lms/login">
            Go to sign in <ArrowRight />
          </Link>
        </Button>
        <p className="mt-4 text-sm text-muted" aria-live="polite">
          Redirecting in {seconds}s…
        </p>
      </div>
    </section>
  );
}
