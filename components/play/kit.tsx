"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { ArrowLeft, Maximize, Minimize, RotateCcw, Star, Volume2, VolumeX } from "lucide-react";
import { api } from "@/lib/client/api";
import { celebrateBadges } from "@/lib/client/celebrate";
import { toast } from "@/lib/client/toast";
import { GRADE_BANDS, type GradeBand, type PlayItem } from "@/lib/play/catalog";
import { bandForGrade } from "@/lib/play/classes";
import { SUBJECTS, type Question, type Subject } from "@/lib/play/questions";
import { cn } from "@/lib/utils";

// ── Local storage (per-viewer conveniences only) ──────────────────────
export function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function writeLocal(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

// ── Sound effects, synthesised with Web Audio (no files to load) ──────
export type Sfx = "click" | "correct" | "wrong" | "hit" | "magic" | "coin" | "level" | "whoosh" | "flip" | "build" | "pop" | "lose" | "tick";

let audioCtx: AudioContext | null = null;
let muted = false;
if (typeof window !== "undefined") muted = readLocal("lucous.play.muted", false);

function ctx() {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") void audioCtx.resume();
  return audioCtx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", gain = 0.15, slideTo?: number) {
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime + start;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(start: number, dur: number, gain = 0.2, filterFreq = 1200) {
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime + start;
  const buf = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * dur)), ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = filterFreq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(ac.destination);
  src.start(t);
}

export function sfx(name: Sfx) {
  if (muted) return;
  switch (name) {
    case "click": return tone(660, 0, 0.06, "triangle", 0.08);
    case "tick": return tone(1200, 0, 0.03, "square", 0.03);
    case "pop": return tone(500, 0, 0.09, "sine", 0.14, 900);
    case "flip": noise(0, 0.08, 0.08, 3000); return tone(420, 0, 0.08, "triangle", 0.05, 640);
    case "correct": tone(660, 0, 0.12, "triangle", 0.14); return tone(990, 0.09, 0.2, "triangle", 0.14);
    case "wrong": tone(220, 0, 0.18, "sawtooth", 0.07, 160); return tone(180, 0.12, 0.22, "sawtooth", 0.06, 120);
    case "hit": noise(0, 0.18, 0.3, 900); return tone(140, 0, 0.2, "square", 0.08, 60);
    case "magic": [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.05, 0.25, "sine", 0.08)); return noise(0, 0.4, 0.05, 6000);
    case "coin": tone(988, 0, 0.08, "square", 0.06); return tone(1319, 0.07, 0.22, "square", 0.06);
    case "level": [523, 659, 784, 1046, 1319].forEach((f, i) => tone(f, i * 0.09, 0.3, "triangle", 0.12)); return;
    case "whoosh": return noise(0, 0.3, 0.12, 2200);
    case "build": noise(0, 0.1, 0.25, 600); tone(200, 0.05, 0.1, "square", 0.06); return noise(0.15, 0.1, 0.2, 700);
    case "lose": [392, 349, 311, 262].forEach((f, i) => tone(f, i * 0.15, 0.3, "triangle", 0.1)); return;
  }
}

export function useMuted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(muted), []);
  const toggle = useCallback(() => {
    muted = !muted;
    writeLocal("lucous.play.muted", muted);
    setM(muted);
  }, []);
  return [m, toggle] as const;
}

export function speakText(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang === "en-IN") ?? null;
  if (voice) u.voice = voice;
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
}

export function confettiBurst(y = 0.5) {
  confetti({ particleCount: 120, spread: 90, origin: { y }, colors: ["#F97316", "#FACC15", "#22C55E", "#38BDF8", "#A855F7"], disableForReducedMotion: true });
}

// ── Server save data ──────────────────────────────────────────────────
/**
 * Loads an activity's save data once and returns a debounced saver.
 * `data` is null until loaded (or when there is no save yet: `loaded` tells them apart).
 */
export function usePlaySave<T extends Record<string, unknown>>(key: string) {
  const [data, setData] = useState<T | null>(null);
  const [loaded, setLoaded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<T | null>(null);

  useEffect(() => {
    let alive = true;
    api<{ data: T | null }>(`/api/student/play/state/${key}`)
      .then((r) => alive && setData(r.data))
      .catch(() => undefined)
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [key]);

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const body = pending.current;
    pending.current = null;
    if (body) void api(`/api/student/play/state/${key}`, { method: "PUT", json: { data: body } }).catch(() => toast.error("Couldn't save your progress. Check your connection."));
  }, [key]);

  const save = useCallback(
    (next: T, immediate = false) => {
      pending.current = next;
      if (immediate) return flush();
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, 1500);
    },
    [flush],
  );

  useEffect(() => () => flush(), [flush]);
  return { data, loaded, save };
}

export type RewardResult = { percent: number; best: number; newBest: boolean; xpGained: number; capped: boolean; leveledUp: boolean; badges: { key: string; name: string; description: string }[] };

/** Reports a finished round; shows XP and badge toasts. */
export function useReward(key: string) {
  const [last, setLast] = useState<RewardResult | null>(null);
  const reward = useCallback(
    async (score: number, maxScore: number) => {
      try {
        const r = await api<RewardResult>("/api/student/play/reward", { method: "POST", json: { key, score: Math.max(0, Math.min(score, maxScore)), maxScore: Math.max(1, maxScore) } });
        setLast(r);
        if (r.xpGained > 0) toast.success(`+${r.xpGained} XP`, { description: r.leveledUp ? "You levelled up!" : r.newBest ? "New best score!" : undefined });
        else if (r.capped) toast.info("Daily XP limit reached for this activity", { description: "Keep playing for fun, more XP tomorrow!" });
        celebrateBadges(r.badges);
        return r;
      } catch {
        return null;
      }
    },
    [key],
  );
  return { reward, last };
}

// ── Preferences: grade band and subjects ──────────────────────────────
export type PlayPrefs = { band: GradeBand; subjects: Subject[] };
const DEFAULT_PREFS: PlayPrefs = { band: "g3", subjects: ["maths"] };

/** Question preferences. With a `grade`, difficulty is fixed to that class; only subjects can change. */
export function usePlayPrefs(grade?: number) {
  const [prefs, setPrefs] = useState<PlayPrefs>(DEFAULT_PREFS);
  useEffect(() => setPrefs(readLocal("lucous.play.prefs", DEFAULT_PREFS)), []);
  const update = useCallback((p: PlayPrefs) => {
    setPrefs(p);
    writeLocal("lucous.play.prefs", p);
  }, []);
  const effective = grade ? { ...prefs, band: bandForGrade(grade) } : prefs;
  return [effective, update] as const;
}

export function PrefsPicker({ prefs, onChange, dark, grade }: { prefs: PlayPrefs; onChange: (p: PlayPrefs) => void; dark?: boolean; grade?: number }) {
  const chip = (active: boolean) =>
    cn(
      "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
      dark
        ? active ? "border-white bg-white text-slate-900" : "border-white/25 bg-white/10 text-white hover:bg-white/20"
        : active ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface text-text hover:border-primary/40",
    );
  return (
    <div className="space-y-3">
      <div>
        <p className={cn("mb-1.5 text-[11px] font-semibold uppercase tracking-wider", dark ? "text-white/70" : "text-muted")}>Class</p>
        {grade ? (
          <p className={cn("text-sm font-semibold", dark ? "text-white" : "text-text")}>Class {grade} questions</p>
        ) : (
        <div className="flex flex-wrap gap-1.5">
          {GRADE_BANDS.map((g) => (
            <button key={g.key} type="button" className={chip(prefs.band === g.key)} onClick={() => onChange({ ...prefs, band: g.key })}>
              {g.label}
            </button>
          ))}
        </div>
        )}
      </div>
      <div>
        <p className={cn("mb-1.5 text-[11px] font-semibold uppercase tracking-wider", dark ? "text-white/70" : "text-muted")}>Subjects</p>
        <div className="flex flex-wrap gap-1.5">
          {SUBJECTS.map((s) => {
            const on = prefs.subjects.includes(s.key);
            return (
              <button
                key={s.key}
                type="button"
                aria-pressed={on}
                className={chip(on)}
                onClick={() => {
                  const next = on ? prefs.subjects.filter((x) => x !== s.key) : [...prefs.subjects, s.key];
                  if (next.length) onChange({ ...prefs, subjects: next });
                }}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Page frame ────────────────────────────────────────────────────────
/** Full-viewport frame for a Play Zone activity: back link, title, sound and full screen. */
export function PlayFrame({ item, children, dark = true, actions }: { item: PlayItem; children: ReactNode; dark?: boolean; actions?: ReactNode }) {
  const [isMuted, toggleMute] = useMuted();
  const [full, setFull] = useState(false);
  const cls = useSearchParams().get("class");
  const back = `/lms/student/play${cls && /^\d{1,2}$/.test(cls) ? `?class=${cls}` : ""}`;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  const iconBtn = cn("inline-flex size-9 items-center justify-center rounded-xl transition", dark ? "bg-white/10 text-white hover:bg-white/20" : "border border-border bg-surface text-text hover:bg-surface-2");

  return (
    <div ref={ref} className={cn("play-root flex min-h-dvh flex-col", dark ? "bg-[#0B1020] text-white" : "bg-bg text-text")}>
      <header className={cn("sticky top-0 z-30 flex h-14 items-center gap-3 px-3 sm:px-5", dark ? "bg-[#0B1020]/85 backdrop-blur" : "border-b border-border bg-surface/90 backdrop-blur")}>
        <Link href={back} className={iconBtn} aria-label="Back to Play Zone">
          <ArrowLeft className="size-4" />
        </Link>
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="hidden size-8 shrink-0 rounded-lg sm:block" style={{ background: `linear-gradient(135deg, ${item.from}, ${item.to})` }} aria-hidden />
          <h1 className="truncate text-[15px] font-semibold">{item.title}</h1>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {actions}
          <button type="button" className={iconBtn} onClick={toggleMute} aria-label={isMuted ? "Turn sound on" : "Turn sound off"} title={isMuted ? "Sound off" : "Sound on"}>
            {isMuted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
          <button
            type="button"
            className={iconBtn}
            aria-label={full ? "Exit full screen" : "Full screen"}
            onClick={() => (document.fullscreenElement ? void document.exitFullscreen() : void ref.current?.requestFullscreen?.().catch(() => undefined))}
          >
            {full ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
          </button>
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}

// ── Results ───────────────────────────────────────────────────────────
export function starsFor(percent: number) {
  return percent >= 90 ? 3 : percent >= 60 ? 2 : percent >= 30 ? 1 : 0;
}

export function ResultCard({
  title,
  percent,
  lines,
  onReplay,
  extra,
  reward,
}: {
  title: string;
  percent: number;
  lines: { label: string; value: ReactNode }[];
  onReplay: () => void;
  extra?: ReactNode;
  reward?: RewardResult | null;
}) {
  const stars = starsFor(percent);
  useEffect(() => {
    if (stars >= 2) {
      sfx("level");
      confettiBurst(0.35);
    } else sfx(stars ? "coin" : "lose");
  }, [stars]);
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 220, damping: 20 }}
      className="mx-auto w-full max-w-sm rounded-3xl bg-white p-6 text-center text-slate-900 shadow-2xl"
    >
      <div className="flex justify-center gap-2" aria-label={`${stars} of 3 stars`}>
        {[0, 1, 2].map((i) => (
          <motion.span key={i} initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.25 + i * 0.18, type: "spring", stiffness: 300, damping: 12 }}>
            <Star className={cn("size-12", i === 1 && "-mt-3 size-14", i < stars ? "fill-amber-400 text-amber-500" : "fill-slate-100 text-slate-200")} />
          </motion.span>
        ))}
      </div>
      <h2 className="mt-3 text-2xl font-bold">{title}</h2>
      <dl className="mt-4 grid grid-cols-2 gap-2 text-left">
        {lines.map((l) => (
          <div key={l.label} className="rounded-xl bg-slate-50 px-3 py-2">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{l.label}</dt>
            <dd className="text-lg font-bold tabular-nums">{l.value}</dd>
          </div>
        ))}
      </dl>
      {reward && (
        <p className="mt-3 text-sm font-semibold text-emerald-600">
          {reward.xpGained > 0 ? `+${reward.xpGained} XP earned` : reward.capped ? "Daily XP limit reached" : "No new XP this time"}
          {reward.newBest && " · New best!"}
        </p>
      )}
      {extra}
      <button type="button" onClick={onReplay} className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 font-bold text-white shadow-lg shadow-orange-500/30 transition hover:brightness-105 active:scale-[0.98]">
        <RotateCcw className="size-4" /> Play again
      </button>
    </motion.div>
  );
}

// ── Question card used by the adventures ──────────────────────────────
export function QuestionCard({
  question,
  onAnswer,
  timeLimit,
  accent = "#7C3AED",
  compact,
}: {
  question: Question;
  onAnswer: (correct: boolean, choice: string) => void;
  /** Seconds; omit for no timer. */
  timeLimit?: number;
  accent?: string;
  compact?: boolean;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [left, setLeft] = useState(timeLimit ?? 0);
  const done = useRef(false);

  useEffect(() => {
    setChosen(null);
    done.current = false;
    setLeft(timeLimit ?? 0);
  }, [question, timeLimit]);

  const choose = useCallback(
    (opt: string | null) => {
      if (done.current) return;
      done.current = true;
      setChosen(opt ?? "__timeout__");
      const right = opt === question.answer;
      sfx(right ? "correct" : "wrong");
      setTimeout(() => onAnswer(right, opt ?? ""), right ? 550 : 1300);
    },
    [onAnswer, question.answer],
  );

  useEffect(() => {
    if (!timeLimit || chosen) return;
    if (left <= 0) return choose(null);
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left, timeLimit, chosen, choose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const i = Number(e.key) - 1;
      if (i >= 0 && i < question.options.length) choose(question.options[i]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [question, choose]);

  return (
    <motion.div
      key={question.prompt}
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 24 }}
      className={cn("w-full rounded-3xl border-4 bg-white/95 text-slate-900 shadow-2xl backdrop-blur", compact ? "p-3 sm:p-4" : "p-4 sm:p-6")}
      style={{ borderColor: accent }}
      role="dialog"
      aria-label="Question"
    >
      <div className="flex items-start gap-3">
        <p className={cn("flex-1 font-bold leading-snug", compact ? "text-base sm:text-lg" : "text-lg sm:text-2xl")}>{question.prompt}</p>
        <button type="button" onClick={() => speakText(question.prompt)} className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200" aria-label="Read aloud">
          <Volume2 className="size-4" />
        </button>
      </div>
      {timeLimit ? (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden>
          <motion.div className="h-full rounded-full" style={{ background: accent }} initial={{ width: "100%" }} animate={{ width: `${(left / timeLimit) * 100}%` }} transition={{ duration: 1, ease: "linear" }} />
        </div>
      ) : null}
      <div className={cn("grid grid-cols-2 gap-2 sm:gap-3", compact ? "mt-3" : "mt-4")}>
        {question.options.map((opt, i) => {
          const state = chosen ? (opt === question.answer ? "right" : opt === chosen ? "wrong" : "idle") : "idle";
          return (
            <motion.button
              key={opt}
              type="button"
              disabled={Boolean(chosen)}
              onClick={() => choose(opt)}
              whileHover={chosen ? undefined : { y: -2 }}
              whileTap={chosen ? undefined : { scale: 0.96 }}
              animate={state === "wrong" ? { x: [0, -8, 8, -5, 5, 0] } : state === "right" ? { scale: [1, 1.06, 1] } : {}}
              className={cn(
                "relative flex min-h-12 items-center justify-center rounded-2xl border-2 px-3 py-2.5 text-center font-bold transition-colors",
                compact ? "text-sm sm:text-base" : "text-base sm:text-lg",
                state === "right" && "border-emerald-500 bg-emerald-50 text-emerald-700",
                state === "wrong" && "border-rose-500 bg-rose-50 text-rose-700",
                state === "idle" && (chosen ? "border-slate-200 bg-white opacity-50" : "border-slate-200 bg-white hover:border-slate-400"),
              )}
            >
              <span className="absolute left-2 top-1.5 hidden text-[10px] font-semibold text-slate-400 sm:block">{i + 1}</span>
              {opt}
            </motion.button>
          );
        })}
      </div>
      <AnimatePresence>
        {chosen && chosen !== question.answer && question.explain && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {question.explain}
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** Formats seconds as m:ss. */
export function clock(s: number) {
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}
