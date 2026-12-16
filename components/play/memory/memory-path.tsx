"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { PlayFrame, ResultCard, sfx, useMuted, usePlaySave, useReward } from "../kit";
import type { PlayProps } from "../router";

/** Reaching this many steps counts as a full score. */
const TARGET = 12;
const CRYSTALS = [
  { color: "#F43F5E", glow: "#FDA4AF", freq: 392 },
  { color: "#F59E0B", glow: "#FDE68A", freq: 440 },
  { color: "#22C55E", glow: "#86EFAC", freq: 494 },
  { color: "#06B6D4", glow: "#67E8F9", freq: 523 },
  { color: "#6366F1", glow: "#A5B4FC", freq: 587 },
  { color: "#D946EF", glow: "#F0ABFC", freq: 659 },
  { color: "#84CC16", glow: "#D9F99D", freq: 698 },
  { color: "#F97316", glow: "#FDBA74", freq: 784 },
  { color: "#14B8A6", glow: "#99F6E4", freq: 880 },
];

let ac: AudioContext | null = null;
function chime(freq: number) {
  try {
    ac ??= new AudioContext();
    const t = ac.currentTime;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "sine";
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + 0.55);
  } catch {
    /* audio unavailable */
  }
}

type Phase = "intro" | "show" | "input" | "over";

export function MemoryPath({ item }: PlayProps) {
  const [muted] = useMuted();
  const { data, save } = usePlaySave<{ best: number }>(item.key);
  const best = data?.best ?? 0;
  const { reward, last } = useReward(item.key);
  const [mode, setMode] = useState<4 | 9>(4);
  const [phase, setPhase] = useState<Phase>("intro");
  const [seq, setSeq] = useState<number[]>([]);
  const [lit, setLit] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const [lives, setLives] = useState(2);
  const [wrongAt, setWrongAt] = useState<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const level = Math.max(0, seq.length - 1);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  const flash = useCallback(
    (i: number, ms: number) => {
      setLit(i);
      if (!muted) chime(CRYSTALS[i].freq);
      timers.current.push(setTimeout(() => setLit(null), ms));
    },
    [muted],
  );

  const play = useCallback(
    (s: number[]) => {
      clear();
      setPhase("show");
      setStep(0);
      const speed = Math.max(260, 620 - s.length * 25);
      s.forEach((c, i) => timers.current.push(setTimeout(() => flash(c, speed * 0.75), 600 + i * speed)));
      timers.current.push(setTimeout(() => setPhase("input"), 600 + s.length * speed));
    },
    [flash],
  );

  const start = (m: 4 | 9) => {
    setMode(m);
    setLives(2);
    const first = [Math.floor(Math.random() * m)];
    setSeq(first);
    play(first);
  };

  const end = (reached: number) => {
    setPhase("over");
    if (reached > best) save({ best: reached }, true);
    void reward(Math.min(reached, TARGET), TARGET);
  };

  const press = (i: number) => {
    if (phase !== "input") return;
    flash(i, 220);
    if (seq[step] === i) {
      if (step + 1 === seq.length) {
        sfx("correct");
        const next = [...seq, Math.floor(Math.random() * mode)];
        setSeq(next);
        setPhase("show");
        timers.current.push(setTimeout(() => play(next), 500));
      } else setStep(step + 1);
    } else {
      sfx("wrong");
      setWrongAt(i);
      setTimeout(() => setWrongAt(null), 500);
      if (lives > 1) {
        setLives(lives - 1);
        timers.current.push(setTimeout(() => play(seq), 900));
      } else {
        setLives(0);
        end(seq.length - 1);
      }
    }
  };

  return (
    <PlayFrame item={item}>
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,#1E1B4B_0%,#0B1020_70%)] px-4 py-6">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {Array.from({ length: 40 }).map((_, i) => (
            <span key={i} className="absolute size-0.5 rounded-full bg-white" style={{ left: `${(i * 41) % 100}%`, top: `${(i * 67) % 100}%`, opacity: 0.2 + ((i * 13) % 10) / 20 }} />
          ))}
        </div>

        {phase === "intro" ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative max-w-md text-center">
            <h2 className="text-3xl font-bold">Memory Path</h2>
            <p className="mt-2 text-white/70">The crystals will glow in a pattern. Tap them in the same order. Each round adds one more step.</p>
            <p className="mt-1 text-sm text-white/50">You have 2 lives. Your best: {best} steps.</p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => start(4)} className="rounded-2xl bg-white/10 p-5 ring-1 ring-white/15 transition hover:-translate-y-1 hover:bg-white/15">
                <span className="block text-2xl font-black">4 crystals</span>
                <span className="text-sm text-white/60">Classic</span>
              </button>
              <button type="button" onClick={() => start(9)} className="rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 p-5 shadow-lg transition hover:-translate-y-1">
                <span className="block text-2xl font-black">9 crystals</span>
                <span className="text-sm text-white/80">Expert</span>
              </button>
            </div>
          </motion.div>
        ) : phase === "over" ? (
          <ResultCard
            title={`You reached ${level} step${level === 1 ? "" : "s"}!`}
            percent={Math.round((Math.min(level, TARGET) / TARGET) * 100)}
            reward={last}
            lines={[
              { label: "Steps", value: level },
              { label: "Best", value: Math.max(best, level) },
            ]}
            onReplay={() => setPhase("intro")}
          />
        ) : (
          <div className="relative flex w-full max-w-md flex-col items-center">
            <div className="mb-6 flex w-full items-center justify-between">
              <div className="flex gap-1">
                {[0, 1].map((i) => (
                  <Heart key={i} className={cn("size-6", i < lives ? "fill-rose-500 text-rose-500" : "text-white/20")} />
                ))}
              </div>
              <p className="text-sm font-semibold text-white/80">{phase === "show" ? "Watch carefully…" : `Your turn: ${step}/${seq.length}`}</p>
              <p className="text-sm font-bold tabular-nums">Level {seq.length}</p>
            </div>
            <div className={cn("grid w-full gap-3 sm:gap-4", mode === 4 ? "grid-cols-2" : "grid-cols-3")}>
              {CRYSTALS.slice(0, mode).map((c, i) => {
                const on = lit === i;
                return (
                  <motion.button
                    key={i}
                    type="button"
                    onPointerDown={() => press(i)}
                    disabled={phase !== "input"}
                    animate={wrongAt === i ? { x: [0, -8, 8, 0] } : { scale: on ? 1.06 : 1 }}
                    transition={{ duration: 0.15 }}
                    className="relative aspect-square w-full disabled:cursor-default"
                    aria-label={`Crystal ${i + 1}`}
                  >
                    <svg viewBox="0 0 100 100" className="size-full overflow-visible" aria-hidden>
                      <defs>
                        <linearGradient id={`cg${i}`} x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0" stopColor={c.glow} />
                          <stop offset="1" stopColor={c.color} />
                        </linearGradient>
                      </defs>
                      {on && <circle cx="50" cy="50" r="48" fill={c.glow} opacity=".35" style={{ filter: "blur(10px)" }} />}
                      <path d="M50 6 L82 30 L74 82 L26 82 L18 30 Z" fill={`url(#cg${i})`} opacity={on ? 1 : 0.45} stroke={on ? "#FFFFFF" : c.color} strokeWidth="3" strokeLinejoin="round" />
                      <path d="M50 6 L50 82 M18 30 L82 30 M50 6 L34 30 L50 82 L66 30 Z" stroke="#FFFFFF" strokeOpacity={on ? 0.7 : 0.25} strokeWidth="2" fill="none" />
                      <path d="M30 34 L38 34 L34 56 Z" fill="#FFFFFF" opacity={on ? 0.8 : 0.3} />
                    </svg>
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </PlayFrame>
  );
}
