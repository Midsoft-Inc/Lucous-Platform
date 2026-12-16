"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";
import { BookOpenCheck, Check, ClipboardList, FlaskConical, LineChart as ChartIcon, Lightbulb, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import type { PlayItem } from "@/lib/play/catalog";
import { cn } from "@/lib/utils";
import { confettiBurst, PlayFrame, sfx, usePlaySave, useReward } from "../kit";

export type Challenge = { id: string; text: string };
export type Column = { key: string; label: string; unit?: string; digits?: number };
export type Trial = Record<string, number | string>;

type LabSave = { done: string[]; trials: Trial[]; predicted?: string };

/** Lab progress: completed challenges and recorded trials, saved to the server. */
export function useLab(item: PlayItem, challenges: Challenge[]) {
  const { data, loaded, save } = usePlaySave<LabSave>(item.key);
  const { reward } = useReward(item.key);
  const [done, setDone] = useState<string[]>([]);
  const [trials, setTrials] = useState<Trial[]>([]);
  const [predicted, setPredicted] = useState<string | undefined>();
  const [flash, setFlash] = useState<Challenge | null>(null);
  const hydrated = useRef(false);
  const rewarded = useRef(false);
  // Latest values for event handlers (so effects never run inside state updaters).
  const state = useRef<LabSave>({ done: [], trials: [] });

  useEffect(() => {
    if (!loaded || hydrated.current) return;
    hydrated.current = true;
    if (data) {
      state.current = { done: data.done ?? [], trials: data.trials ?? [], predicted: data.predicted };
      setDone(state.current.done);
      setTrials(state.current.trials);
      setPredicted(state.current.predicted);
      rewarded.current = state.current.done.length >= challenges.length;
    }
  }, [loaded, data, challenges.length]);

  const update = useCallback(
    (patch: Partial<LabSave>) => {
      state.current = { ...state.current, ...patch };
      if (patch.done) setDone(patch.done);
      if (patch.trials) setTrials(patch.trials);
      if ("predicted" in patch) setPredicted(patch.predicted);
      save(state.current);
    },
    [save],
  );

  const complete = useCallback(
    (id: string) => {
      if (!hydrated.current || state.current.done.includes(id)) return;
      const next = [...state.current.done, id];
      update({ done: next });
      const ch = challenges.find((c) => c.id === id);
      if (ch) {
        sfx("correct");
        setFlash(ch);
        setTimeout(() => setFlash(null), 2600);
      }
      if (next.length >= challenges.length && !rewarded.current) {
        rewarded.current = true;
        confettiBurst(0.3);
        void reward(next.length, challenges.length);
      }
    },
    [challenges, update, reward],
  );

  const addTrial = useCallback(
    (row: Trial) => {
      sfx("pop");
      update({ trials: [...state.current.trials, row].slice(-40) });
    },
    [update],
  );

  const clearTrials = useCallback(() => update({ trials: [] }), [update]);
  const predict = useCallback((p: string) => update({ predicted: p }), [update]);

  return { done, trials, addTrial, clearTrials, complete, flash, predicted, predict, loaded };
}

type LabProps = {
  item: PlayItem;
  lab: ReturnType<typeof useLab>;
  challenges: Challenge[];
  /** The experiment itself. */
  stage: ReactNode;
  /** Variable sliders and switches. */
  controls: ReactNode;
  /** Live readings shown under the stage. */
  readings: { label: string; value: string; tone?: string }[];
  columns: Column[];
  chart?: { x: string; y: string; line?: boolean };
  onRecord: () => void;
  recordLabel?: string;
  /** Prediction asked before the first experiment. */
  question: { prompt: string; options: string[]; answer: string; why: string };
  theory: ReactNode;
};

export function LabShell({ item, lab, challenges, stage, controls, readings, columns, chart, onRecord, recordLabel = "Record trial", question, theory }: LabProps) {
  const [tab, setTab] = useState<"vars" | "data" | "goals" | "learn">("vars");
  const [showPredict, setShowPredict] = useState(false);
  useEffect(() => {
    if (lab.loaded && !lab.predicted) setShowPredict(true);
  }, [lab.loaded, lab.predicted]);

  const tabs = [
    { key: "vars", label: "Variables", icon: SlidersHorizontal },
    { key: "data", label: `Data (${lab.trials.length})`, icon: ClipboardList },
    { key: "goals", label: `Goals ${lab.done.length}/${challenges.length}`, icon: BookOpenCheck },
    { key: "learn", label: "Learn", icon: Lightbulb },
  ] as const;

  return (
    <PlayFrame item={item} dark={false}>
      <div className="mx-auto grid w-full max-w-[1400px] flex-1 gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Stage */}
        <section className="flex min-w-0 flex-col gap-3">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-[#0F172A] shadow-card">
            {stage}
            <AnimatePresence>
              {lab.flash && (
                <motion.div initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }} className="absolute inset-x-3 top-3 z-10 mx-auto flex max-w-md items-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg">
                  <Check className="size-4 shrink-0" /> Goal complete: {lab.flash.text}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {readings.map((r) => (
              <div key={r.label} className="rounded-2xl border border-border bg-surface px-3 py-2.5 shadow-soft">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{r.label}</p>
                <p className="mt-0.5 text-lg font-bold tabular-nums" style={r.tone ? { color: r.tone } : undefined}>
                  {r.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Panel */}
        <aside className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-card lg:max-h-[calc(100dvh-5rem)]">
          <div className="grid grid-cols-4 border-b border-border" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={cn("flex flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-semibold transition", tab === t.key ? "bg-primary-soft/60 text-primary" : "text-muted hover:text-text")}
              >
                <t.icon className="size-4" />
                <span className="truncate">{t.label}</span>
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            {tab === "vars" && (
              <div className="space-y-5">
                {controls}
                <button type="button" onClick={onRecord} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary font-semibold text-primary-fg shadow-soft transition hover:bg-primary/90 active:scale-[0.98]">
                  <Plus className="size-4" /> {recordLabel}
                </button>
                {lab.trials.length > 0 && (
                  <button type="button" onClick={() => setTab("data")} className="w-full text-center text-xs font-semibold text-primary">
                    View {lab.trials.length} recorded trial{lab.trials.length === 1 ? "" : "s"} →
                  </button>
                )}
              </div>
            )}
            {tab === "data" && <DataView trials={lab.trials} columns={columns} chart={chart} onClear={lab.clearTrials} />}
            {tab === "goals" && (
              <ul className="space-y-2">
                {challenges.map((c) => {
                  const ok = lab.done.includes(c.id);
                  return (
                    <li key={c.id} className={cn("flex items-start gap-3 rounded-2xl border p-3 text-sm transition", ok ? "border-success/30 bg-success-soft/50" : "border-border")}>
                      <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full", ok ? "bg-success text-white" : "border-2 border-border")}>{ok && <Check className="size-3" />}</span>
                      <span className={ok ? "text-text" : "text-muted"}>{c.text}</span>
                    </li>
                  );
                })}
                <li className="pt-2 text-xs text-muted">Complete every goal to earn XP for this lab.</li>
              </ul>
            )}
            {tab === "learn" && (
              <div className="prose-sm space-y-3 text-sm leading-relaxed text-text [&_b]:font-semibold [&_p]:text-muted">
                {lab.predicted && (
                  <div className="rounded-2xl bg-surface-2 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">Your prediction</p>
                    <p className="mt-1 font-semibold text-text">{lab.predicted}</p>
                    <p className={cn("mt-1 text-xs font-semibold", lab.predicted === question.answer ? "text-success" : "text-warning")}>{lab.predicted === question.answer ? "Correct!" : `The experiment shows: ${question.answer}`}</p>
                    <p className="mt-1 text-xs">{question.why}</p>
                  </div>
                )}
                {theory}
              </div>
            )}
          </div>
        </aside>
      </div>

      <AnimatePresence>
        {showPredict && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0 }} className="w-full max-w-md rounded-3xl bg-surface p-6 text-text shadow-pop" role="dialog" aria-modal="true" aria-labelledby="predict-title">
              <span className="flex size-12 items-center justify-center rounded-2xl" style={{ background: `linear-gradient(135deg, ${item.from}, ${item.to})` }}>
                <FlaskConical className="size-6 text-white" />
              </span>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-primary">Make a prediction</p>
              <h2 id="predict-title" className="mt-1 text-lg font-bold leading-snug">
                {question.prompt}
              </h2>
              <div className="mt-4 space-y-2">
                {question.options.map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => {
                      sfx("click");
                      lab.predict(o);
                      setShowPredict(false);
                    }}
                    className="w-full rounded-2xl border border-border px-4 py-3 text-left text-sm font-semibold transition hover:border-primary/50 hover:bg-primary-soft/40"
                  >
                    {o}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted">Then run the experiment to find out. Check the Learn tab afterwards.</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PlayFrame>
  );
}

function fmt(v: number | string, digits = 2) {
  return typeof v === "number" ? (Number.isInteger(v) ? String(v) : v.toFixed(digits)) : v;
}

function DataView({ trials, columns, chart, onClear }: { trials: Trial[]; columns: Column[]; chart?: { x: string; y: string; line?: boolean }; onClear: () => void }) {
  const numeric = columns.filter((c) => trials.some((t) => typeof t[c.key] === "number"));
  const [x, setX] = useState(chart?.x ?? numeric[0]?.key ?? "");
  const [y, setY] = useState(chart?.y ?? numeric[1]?.key ?? "");
  const points = useMemo(
    () =>
      trials
        .filter((t) => typeof t[x] === "number" && typeof t[y] === "number")
        .map((t) => ({ x: t[x] as number, y: t[y] as number }))
        .sort((a, b) => a.x - b.x),
    [trials, x, y],
  );
  if (!trials.length)
    return (
      <div className="flex flex-col items-center py-10 text-center text-sm text-muted">
        <ChartIcon className="mb-2 size-8 opacity-40" />
        No trials yet. Set the variables and press <b className="text-text">Record trial</b>.
      </div>
    );
  const label = (k: string) => {
    const c = columns.find((c) => c.key === k);
    return c ? `${c.label}${c.unit ? ` (${c.unit})` : ""}` : k;
  };
  return (
    <div className="space-y-4">
      {numeric.length >= 2 && (
        <div className="rounded-2xl border border-border p-3">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1">
              <span className="text-muted">Y</span>
              <select value={y} onChange={(e) => setY(e.target.value)} className="rounded-lg border border-border bg-surface-2 px-2 py-1 font-semibold">
                {numeric.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1">
              <span className="text-muted">against X</span>
              <select value={x} onChange={(e) => setX(e.target.value)} className="rounded-lg border border-border bg-surface-2 px-2 py-1 font-semibold">
                {numeric.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              {chart?.line ? (
                <LineChart data={points} margin={{ top: 8, right: 8, bottom: 16, left: -8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" />
                  <XAxis dataKey="x" type="number" domain={["auto", "auto"]} tick={{ fontSize: 11, fill: "rgb(var(--muted))" }} label={{ value: label(x), position: "insideBottom", offset: -8, fontSize: 11, fill: "rgb(var(--muted))" }} />
                  <YAxis tick={{ fontSize: 11, fill: "rgb(var(--muted))" }} />
                  <Tooltip formatter={(v: number) => fmt(v)} labelFormatter={(v: number) => `${label(x)}: ${fmt(v)}`} />
                  <Line type="monotone" dataKey="y" name={label(y)} stroke="rgb(var(--primary))" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              ) : (
                <ScatterChart margin={{ top: 8, right: 8, bottom: 16, left: -8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border))" />
                  <XAxis dataKey="x" type="number" name={label(x)} domain={["auto", "auto"]} tick={{ fontSize: 11, fill: "rgb(var(--muted))" }} label={{ value: label(x), position: "insideBottom", offset: -8, fontSize: 11, fill: "rgb(var(--muted))" }} />
                  <YAxis dataKey="y" type="number" name={label(y)} domain={["auto", "auto"]} tick={{ fontSize: 11, fill: "rgb(var(--muted))" }} />
                  <Tooltip formatter={(v: number) => fmt(v)} />
                  <Scatter data={points} fill="rgb(var(--primary))" line={{ stroke: "rgb(var(--primary))", strokeOpacity: 0.4 }} />
                </ScatterChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      )}
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full text-left text-xs">
          <thead className="bg-surface-2 text-muted">
            <tr>
              <th className="px-2.5 py-2 font-semibold">#</th>
              {columns.map((c) => (
                <th key={c.key} className="whitespace-nowrap px-2.5 py-2 font-semibold">
                  {c.label}
                  {c.unit && <span className="font-normal"> ({c.unit})</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {trials.map((t, i) => (
              <tr key={i} className="border-t border-border">
                <td className="px-2.5 py-1.5 text-muted">{i + 1}</td>
                {columns.map((c) => (
                  <td key={c.key} className="whitespace-nowrap px-2.5 py-1.5 font-medium tabular-nums">
                    {t[c.key] === undefined ? "–" : fmt(t[c.key], c.digits)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" onClick={onClear} className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-danger">
        <Trash2 className="size-3.5" /> Clear data
      </button>
    </div>
  );
}

// ── Controls ──────────────────────────────────────────────────────────
export function Slider({ label, value, min, max, step = 1, unit, onChange, digits = 0, hint }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void; digits?: number; hint?: string }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold">{label}</span>
        <span className="rounded-lg bg-surface-2 px-2 py-0.5 font-bold tabular-nums text-primary">
          {value.toFixed(digits)}
          {unit && <span className="ml-0.5 text-xs font-semibold text-muted">{unit}</span>}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="lab-range mt-2 h-2 w-full cursor-pointer appearance-none rounded-full outline-none"
        style={{ background: `linear-gradient(to right, rgb(var(--primary)) ${pct}%, rgb(var(--border)) ${pct}%)` }}
      />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string; color?: string }[]; onChange: (v: T) => void }) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => {
              sfx("click");
              onChange(o.value);
            }}
            className={cn("inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition", value === o.value ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface hover:border-primary/40")}
          >
            {o.color && <span className="size-2.5 rounded-full ring-1 ring-black/10" style={{ background: o.color }} />}
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** requestAnimationFrame loop with delta time in seconds (capped to avoid jumps). */
export function useFrame(cb: (dt: number) => void, running = true) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ref.current(dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);
}
