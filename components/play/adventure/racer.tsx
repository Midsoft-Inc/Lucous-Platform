"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Settings2, Trophy } from "lucide-react";
import { questionStream, shuffled, type Question } from "@/lib/play/questions";
import { cn } from "@/lib/utils";
import { PlayFrame, PrefsPicker, ResultCard, sfx, usePlayPrefs, usePlaySave, useReward } from "../kit";
import type { PlayProps } from "../router";

const GATES = 12;
const GAP = 900; // distance between gates
const FINISH = GAP * (GATES + 0.6);
const VIEW = 2200; // how far ahead we draw
const BASE_SPEED = 360;
const COMETS = [
  { key: "blaze", name: "Blaze", color: "#F97316" },
  { key: "aqua", name: "Aqua", color: "#22D3EE" },
  { key: "nova", name: "Nova", color: "#E879F9" },
  { key: "zap", name: "Zap", color: "#FACC15" },
];

type Gate = { z: number; q: Question; options: string[]; result?: "right" | "wrong" };
type Racer = { name: string; color: string; z: number; speed: number; lane: number };

function makeGate(z: number, q: Question): Gate {
  const wrong = shuffled(q.options.filter((o) => o !== q.answer)).slice(0, 2);
  return { z, q, options: shuffled([q.answer, ...wrong]) };
}

export function CometRacer({ item, grade }: PlayProps) {
  const [prefs, setPrefs] = usePlayPrefs(grade);
  const [phase, setPhase] = useState<"menu" | "count" | "race" | "done">("menu");
  const [comet, setComet] = useState(COMETS[0]);
  const [showPrefs, setShowPrefs] = useState(false);
  const { data, save } = usePlaySave<{ best: number; wins: number }>(item.key);
  const { reward, last } = useReward(item.key);
  const [result, setResult] = useState<{ place: number; correct: number; time: number } | null>(null);
  const [round, setRound] = useState(0);

  const finish = useCallback(
    (place: number, correct: number, time: number) => {
      setResult({ place, correct, time });
      setPhase("done");
      void reward(correct, GATES);
      save({ best: Math.max(data?.best ?? 0, correct), wins: (data?.wins ?? 0) + (place === 1 ? 1 : 0) }, true);
    },
    [reward, save, data],
  );

  return (
    <PlayFrame
      item={item}
      actions={
        <button type="button" onClick={() => setShowPrefs(true)} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-sm font-semibold hover:bg-white/20">
          <Settings2 className="size-4" /> <span className="hidden sm:inline">Questions</span>
        </button>
      }
    >
      <div className="relative flex flex-1 flex-col items-center justify-center bg-[#05030F]">
        {phase === "menu" && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-lg px-4 text-center">
            <h2 className="bg-gradient-to-r from-orange-400 via-pink-400 to-violet-400 bg-clip-text text-4xl font-black text-transparent">Comet Racer</h2>
            <p className="mt-2 text-white/70">Steer into the gate with the right answer to boost. Wrong gates slow you down. First to the finish wins!</p>
            <p className="mt-1 text-xs text-white/50">
              Best: {data?.best ?? 0}/{GATES} correct · Wins: {data?.wins ?? 0}
            </p>
            <p className="mb-2 mt-6 text-sm font-semibold">Choose your comet</p>
            <div className="grid grid-cols-4 gap-2">
              {COMETS.map((c) => (
                <button key={c.key} type="button" onClick={() => { sfx("click"); setComet(c); }} className={cn("rounded-2xl p-3 ring-2 transition", comet.key === c.key ? "bg-white/10 ring-white" : "ring-transparent hover:bg-white/5")}>
                  <span className="mx-auto block size-10 rounded-full" style={{ background: `radial-gradient(circle at 35% 35%, #fff, ${c.color} 45%, ${c.color}00 75%)`, boxShadow: `0 0 24px ${c.color}` }} />
                  <span className="mt-2 block text-xs font-bold">{c.name}</span>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => { sfx("whoosh"); setRound((r) => r + 1); setPhase("race"); }} className="mt-6 h-14 w-full rounded-2xl bg-gradient-to-r from-orange-500 to-pink-500 text-lg font-black shadow-lg shadow-pink-500/30 transition hover:brightness-110 active:scale-[0.98]">
              Race!
            </button>
            <p className="mt-3 text-xs text-white/40">Controls: ← → arrow keys, A / D, or tap the left and right side of the track.</p>
          </motion.div>
        )}
        {phase === "race" && <Race key={round} player={comet} prefsBand={prefs.band} prefsSubjects={prefs.subjects} onFinish={finish} />}
        {phase === "done" && result && (
          <div className="p-4">
            <ResultCard
              title={result.place === 1 ? "You won the race!" : `You finished ${["", "1st", "2nd", "3rd", "4th"][result.place]}`}
              percent={Math.round((result.correct / GATES) * 100)}
              reward={last}
              lines={[
                { label: "Place", value: <span className="inline-flex items-center gap-1">{result.place === 1 && <Trophy className="size-4 text-amber-500" />}{["", "1st", "2nd", "3rd", "4th"][result.place]}</span> },
                { label: "Right gates", value: `${result.correct}/${GATES}` },
                { label: "Time", value: `${result.time.toFixed(1)}s` },
                { label: "Comet", value: comet.name },
              ]}
              onReplay={() => setPhase("menu")}
            />
          </div>
        )}
      </div>

      <AnimatePresence>
        {showPrefs && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="w-full max-w-md rounded-3xl bg-[#151B33] p-6 text-white shadow-2xl ring-1 ring-white/10" role="dialog" aria-modal="true" aria-label="Question settings">
              <h2 className="text-xl font-bold">Race questions</h2>
              <div className="mt-5">
                <PrefsPicker prefs={prefs} onChange={setPrefs} dark grade={grade} />
              </div>
              <button type="button" onClick={() => setShowPrefs(false)} className="mt-6 h-12 w-full rounded-2xl bg-gradient-to-r from-orange-500 to-pink-500 font-bold">
                Done
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PlayFrame>
  );
}

function Race({ player, prefsBand, prefsSubjects, onFinish }: { player: (typeof COMETS)[number]; prefsBand: Parameters<typeof questionStream>[0]; prefsSubjects: Parameters<typeof questionStream>[1]; onFinish: (place: number, correct: number, time: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const nextQ = useMemo(() => questionStream(prefsBand, prefsSubjects), [prefsBand, prefsSubjects]);
  const [hud, setHud] = useState<{ q: Question | null; options: string[]; gate: number; correct: number; flash: "right" | "wrong" | null; count: number; positions: { name: string; color: string; p: number; you: boolean }[] }>({ q: null, options: [], gate: 0, correct: 0, flash: null, count: 3, positions: [] });
  const st = useRef({
    z: 0,
    speed: 0,
    lane: 1,
    laneX: 1,
    boost: 0,
    slow: 0,
    shake: 0,
    time: 0,
    started: false,
    done: false,
    correct: 0,
    gates: [] as Gate[],
    rivals: [] as Racer[],
    stars: Array.from({ length: 160 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() })),
    trail: [] as { x: number; y: number; a: number }[],
  });

  useEffect(() => {
    const s = st.current;
    s.gates = Array.from({ length: GATES }, (_, i) => makeGate(GAP * (i + 1), nextQ()));
    s.rivals = COMETS.filter((c) => c.key !== player.key).map((c, i) => ({ name: c.name, color: c.color, z: 0, speed: BASE_SPEED * (0.97 + i * 0.05), lane: i }));
    let n = 3;
    sfx("tick");
    const t = setInterval(() => {
      n -= 1;
      setHud((h) => ({ ...h, count: n }));
      if (n > 0) sfx("tick");
      else {
        sfx("whoosh");
        s.started = true;
        clearInterval(t);
      }
    }, 800);
    return () => clearInterval(t);
  }, [nextQ, player.key]);

  const steer = useCallback((d: -1 | 1) => {
    const s = st.current;
    const next = Math.max(0, Math.min(2, s.lane + d));
    if (next !== s.lane) sfx("click");
    s.lane = next;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowLeft", "a", "A"].includes(e.key)) {
        e.preventDefault();
        steer(-1);
      }
      if (["ArrowRight", "d", "D"].includes(e.key)) {
        e.preventDefault();
        steer(1);
      }
      if (["1", "2", "3"].includes(e.key)) st.current.lane = Number(e.key) - 1;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [steer]);

  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    let raf = 0;
    let last = performance.now();
    let hudTimer = 0;

    const resize = () => {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = r.width * dpr;
      cv.height = r.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = st.current;
      const W = cv.clientWidth;
      const H = cv.clientHeight;
      const horizon = H * 0.34;
      const roadW = W * 0.9;
      const proj = (dz: number, laneOffset: number) => {
        const k = 260 / (dz + 260);
        return { x: W / 2 + laneOffset * (roadW / 3) * k, y: horizon + (H - horizon) * k, k };
      };

      // ── Update ──
      if (s.started && !s.done) {
        s.time += dt;
        const target = BASE_SPEED * (1 + (s.boost > 0 ? 0.7 : 0) - (s.slow > 0 ? 0.45 : 0));
        s.speed += (target - s.speed) * Math.min(1, dt * 3);
        s.boost = Math.max(0, s.boost - dt);
        s.slow = Math.max(0, s.slow - dt);
        s.z += s.speed * dt;
        for (const r of s.rivals) {
          r.z += r.speed * dt * (0.92 + Math.sin(now / 900 + r.lane) * 0.08);
          r.lane = 1 + Math.sin(now / 1400 + r.speed) * 0.9;
        }
        for (const g of s.gates) {
          if (!g.result && s.z >= g.z) {
            const ok = g.options[s.lane] === g.q.answer;
            g.result = ok ? "right" : "wrong";
            if (ok) {
              s.correct += 1;
              s.boost = 1.6;
              sfx("correct");
            } else {
              s.slow = 1.4;
              s.shake = 0.4;
              sfx("wrong");
            }
            setHud((h) => ({ ...h, flash: g.result ?? null, correct: s.correct }));
            setTimeout(() => setHud((h) => ({ ...h, flash: null })), 700);
          }
        }
        if (s.z >= FINISH) {
          s.done = true;
          const place = 1 + s.rivals.filter((r) => r.z >= FINISH).length;
          sfx(place === 1 ? "level" : "coin");
          setTimeout(() => onFinishRef.current(place, s.correct, s.time), 600);
        }
      }
      s.laneX += (s.lane - s.laneX) * Math.min(1, dt * 10);
      s.shake = Math.max(0, s.shake - dt);

      // ── Draw ──
      ctx.save();
      if (s.shake > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 6);
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#05030F");
      sky.addColorStop(0.35, "#1E1B4B");
      sky.addColorStop(1, "#4C1D95");
      ctx.fillStyle = sky;
      ctx.fillRect(-20, -20, W + 40, H + 40);
      // stars rushing past
      const sp = s.speed / BASE_SPEED;
      for (const star of s.stars) {
        star.z -= dt * 0.25 * (0.4 + sp);
        if (star.z <= 0.02) {
          star.z = 1;
          star.x = Math.random() * 2 - 1;
          star.y = Math.random() * 2 - 1;
        }
        const x = W / 2 + (star.x / star.z) * W * 0.25;
        const y = horizon * 0.8 + (star.y / star.z) * H * 0.25;
        if (x < 0 || x > W || y < 0 || y > H) continue;
        ctx.fillStyle = `rgba(255,255,255,${Math.min(1, 1.2 - star.z)})`;
        ctx.fillRect(x, y, (1 - star.z) * 3, (1 - star.z) * 3);
      }
      // planet
      ctx.beginPath();
      ctx.fillStyle = "#F97316";
      ctx.arc(W * 0.82, horizon * 0.55, H * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(253,186,116,0.6)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(W * 0.82, horizon * 0.55, H * 0.15, H * 0.03, -0.3, 0, Math.PI * 2);
      ctx.stroke();

      // track
      const far = proj(VIEW, 0);
      const near = proj(0, 0);
      const trackGrad = ctx.createLinearGradient(0, far.y, 0, H);
      trackGrad.addColorStop(0, "rgba(124,58,237,0.15)");
      trackGrad.addColorStop(1, "rgba(124,58,237,0.55)");
      ctx.fillStyle = trackGrad;
      ctx.beginPath();
      ctx.moveTo(proj(VIEW, -1.5).x, far.y);
      ctx.lineTo(proj(VIEW, 1.5).x, far.y);
      ctx.lineTo(proj(0, 1.5).x, near.y);
      ctx.lineTo(proj(0, -1.5).x, near.y);
      ctx.fill();
      // lane lines and moving stripes
      for (const off of [-1.5, -0.5, 0.5, 1.5]) {
        ctx.strokeStyle = Math.abs(off) === 1.5 ? "#C084FC" : "rgba(255,255,255,0.25)";
        ctx.lineWidth = Math.abs(off) === 1.5 ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(proj(VIEW, off).x, far.y);
        ctx.lineTo(proj(0, off).x, near.y);
        ctx.stroke();
      }
      for (let d = 120 - (s.z % 120); d < VIEW; d += 120) {
        const a = proj(d, -1.5);
        const b = proj(d, 1.5);
        ctx.strokeStyle = `rgba(232,121,249,${0.35 * a.k})`;
        ctx.lineWidth = 2 * a.k;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // finish line
      const fz = FINISH - s.z;
      if (fz > 0 && fz < VIEW) {
        const a = proj(fz, -1.5);
        const b = proj(fz, 1.5);
        const sq = 12;
        for (let i = 0; i < sq; i++)
          for (let j = 0; j < 2; j++) {
            ctx.fillStyle = (i + j) % 2 ? "#fff" : "#0F172A";
            ctx.fillRect(a.x + ((b.x - a.x) * i) / sq, a.y - j * 8 * a.k, (b.x - a.x) / sq + 1, 8 * a.k);
          }
      }

      // gates (far to near)
      for (const g of [...s.gates].reverse()) {
        const dz = g.z - s.z;
        if (dz < -40 || dz > VIEW) continue;
        for (let i = 0; i < 3; i++) {
          const p = proj(Math.max(1, dz), i - 1);
          const w = (roadW / 3) * p.k * 0.86;
          const h = w * 0.62;
          const right = g.result && g.options[i] === g.q.answer;
          const chosenWrong = g.result === "wrong" && i === s.lane && g.options[i] !== g.q.answer;
          const col = right ? "#22C55E" : chosenWrong ? "#F43F5E" : ["#38BDF8", "#E879F9", "#FACC15"][i];
          ctx.globalAlpha = Math.min(1, (VIEW - dz) / 500);
          ctx.strokeStyle = col;
          ctx.lineWidth = Math.max(2, 7 * p.k);
          ctx.shadowColor = col;
          ctx.shadowBlur = 18 * p.k;
          ctx.beginPath();
          ctx.moveTo(p.x - w / 2, p.y);
          ctx.lineTo(p.x - w / 2, p.y - h * 0.6);
          ctx.quadraticCurveTo(p.x, p.y - h * 1.25, p.x + w / 2, p.y - h * 0.6);
          ctx.lineTo(p.x + w / 2, p.y);
          ctx.stroke();
          ctx.shadowBlur = 0;
          // answer plate
          const fs = Math.max(9, 34 * p.k);
          ctx.font = `800 ${fs}px Poppins, system-ui, sans-serif`;
          const label = g.options[i];
          const tw = Math.min(w * 0.95, ctx.measureText(label).width + fs);
          ctx.fillStyle = "rgba(15,23,42,0.85)";
          ctx.beginPath();
          ctx.roundRect(p.x - tw / 2, p.y - h * 0.62 - fs * 0.9, tw, fs * 1.4, fs * 0.4);
          ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(label, p.x, p.y - h * 0.62 - fs * 0.2, w * 0.9);
          ctx.globalAlpha = 1;
        }
      }

      // rivals
      for (const r of s.rivals) {
        const dz = r.z - s.z + 120;
        if (dz < 10 || dz > VIEW) continue;
        const p = proj(dz, r.lane - 1);
        drawComet(ctx, p.x, p.y - 18 * p.k, 22 * p.k, r.color, false);
      }

      // player
      const me = proj(120, s.laneX - 1);
      s.trail.unshift({ x: me.x, y: me.y - 18 * me.k, a: 1 });
      s.trail = s.trail.slice(0, 18);
      s.trail.forEach((t, i) => {
        ctx.fillStyle = hexA(player.color, 0.5 * (1 - i / 18));
        ctx.beginPath();
        ctx.arc(t.x + (Math.random() - 0.5) * 4, t.y + i * 3 * me.k, 22 * me.k * (1 - i / 22), 0, Math.PI * 2);
        ctx.fill();
      });
      drawComet(ctx, me.x, me.y - 18 * me.k, 26 * me.k, player.color, s.boost > 0);
      ctx.restore();

      // HUD positions (throttled)
      hudTimer += dt;
      if (hudTimer > 0.15) {
        hudTimer = 0;
        const upcoming = s.gates.find((g) => !g.result) ?? null;
        setHud((h) => ({
          ...h,
          q: upcoming?.q ?? null,
          options: upcoming?.options ?? [],
          gate: s.gates.filter((g) => g.result).length,
          positions: [{ name: "You", color: player.color, p: Math.min(1, s.z / FINISH), you: true }, ...s.rivals.map((r) => ({ name: r.name, color: r.color, p: Math.min(1, r.z / FINISH), you: false }))],
        }));
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [player]);

  return (
    <div className="relative flex w-full flex-1 flex-col">
      <canvas
        ref={canvas}
        className="absolute inset-0 size-full touch-none"
        onPointerDown={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          steer(e.clientX - r.left < r.width / 2 ? -1 : 1);
        }}
        aria-label="Race track. Use the left and right arrow keys to change lanes."
      />
      {/* Question */}
      <div className="pointer-events-none relative z-10 mx-auto mt-3 w-full max-w-2xl px-3">
        {hud.q && (
          <motion.div key={hud.q.prompt} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className={cn("rounded-2xl border-2 bg-white/95 px-4 py-3 text-center text-slate-900 shadow-2xl transition-colors", hud.flash === "right" ? "border-emerald-400" : hud.flash === "wrong" ? "border-rose-400" : "border-violet-400")}>
            <p className="text-[11px] font-bold uppercase tracking-widest text-violet-600">
              Gate {Math.min(GATES, hud.gate + 1)} of {GATES}
            </p>
            <p className="text-lg font-black leading-snug sm:text-2xl">{hud.q.prompt}</p>
          </motion.div>
        )}
      </div>
      {/* Race positions */}
      <div className="pointer-events-none absolute left-3 top-1/3 z-10 hidden w-40 space-y-1.5 sm:block">
        {[...hud.positions]
          .sort((a, b) => b.p - a.p)
          .map((r, i) => (
            <div key={r.name} className={cn("flex items-center gap-2 rounded-xl px-2 py-1 text-xs font-bold", r.you ? "bg-white/20" : "bg-black/30")}>
              <span className="w-4 text-white/60">{i + 1}</span>
              <span className="size-3 rounded-full" style={{ background: r.color, boxShadow: `0 0 8px ${r.color}` }} />
              <span className="flex-1">{r.name}</span>
            </div>
          ))}
      </div>
      <div className="pointer-events-none absolute right-3 top-1/3 z-10 rounded-2xl bg-black/30 px-3 py-2 text-center">
        <p className="text-[10px] font-bold uppercase text-white/60">Right</p>
        <p className="text-2xl font-black text-emerald-300">{hud.correct}</p>
      </div>
      {/* Progress bar */}
      <div className="pointer-events-none absolute inset-x-4 bottom-20 z-10 h-2 rounded-full bg-white/15 sm:bottom-6">
        {hud.positions.map((r) => (
          <span key={r.name} className={cn("absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full", r.you ? "size-4 ring-2 ring-white" : "size-2.5")} style={{ left: `${r.p * 100}%`, background: r.color }} />
        ))}
      </div>
      {/* Countdown */}
      <AnimatePresence>
        {hud.count > 0 && (
          <motion.div key={hud.count} className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center text-9xl font-black text-white" initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }}>
            {hud.count}
          </motion.div>
        )}
      </AnimatePresence>
      {/* Mobile controls */}
      <div className="absolute inset-x-3 bottom-3 z-10 flex justify-between sm:hidden">
        <button type="button" onPointerDown={(e) => (e.stopPropagation(), steer(-1))} className="inline-flex size-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur" aria-label="Steer left">
          <ChevronLeft className="size-7" />
        </button>
        <button type="button" onPointerDown={(e) => (e.stopPropagation(), steer(1))} className="inline-flex size-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur" aria-label="Steer right">
          <ChevronRight className="size-7" />
        </button>
      </div>
    </div>
  );
}

function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function drawComet(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, boost: boolean) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * (boost ? 3 : 2.2));
  glow.addColorStop(0, hexA(color, 0.7));
  glow.addColorStop(1, hexA(color, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * (boost ? 3 : 2.2), 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  core.addColorStop(0, "#FFFFFF");
  core.addColorStop(0.45, color);
  core.addColorStop(1, hexA(color, 0.9));
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
