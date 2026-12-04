"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlarmClock, Candy, CupSoda, IceCreamCone, Notebook, PartyPopper, Pencil, PiggyBank, ShoppingCart, User } from "lucide-react";
import { getActivity } from "@/lib/activities";
import { cn } from "@/lib/utils";
import { ChoiceButton, GameShell, Prompt, SimShell, numberChoices, pick, rand, shuffle, useChoice, type ActivityProps, type RoundProps, ThingTile, type Thing } from "./kit";

// ── Shared pieces ─────────────────────────────────────────────────────
function Clock({ hour, minute = 0, size = 180 }: { hour: number; minute?: number; size?: number }) {
  const hourAngle = (hour % 12) * 30 + minute / 2;
  const minuteAngle = minute * 6;
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={minute === 30 ? `Half past ${hour}` : `${hour} o'clock`}>
      <circle cx="100" cy="100" r="94" fill="#fff" stroke="#EA580C" strokeWidth="8" />
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1;
        const a = (n * 30 - 90) * (Math.PI / 180);
        return (
          <text key={n} x={100 + Math.cos(a) * 72} y={100 + Math.sin(a) * 72} textAnchor="middle" dominantBaseline="central" fontSize="18" fontWeight="700" fill="#1C1917">
            {n}
          </text>
        );
      })}
      <g style={{ transform: `rotate(${hourAngle}deg)`, transformOrigin: "100px 100px", transition: "transform 0.5s ease" }}>
        <line x1="100" y1="100" x2="100" y2="58" stroke="#1C1917" strokeWidth="8" strokeLinecap="round" />
      </g>
      <g style={{ transform: `rotate(${minuteAngle}deg)`, transformOrigin: "100px 100px", transition: "transform 0.5s ease" }}>
        <line x1="100" y1="100" x2="100" y2="32" stroke="#EA580C" strokeWidth="5" strokeLinecap="round" />
      </g>
      <circle cx="100" cy="100" r="7" fill="#F59E0B" />
    </svg>
  );
}

type Money = { value: number; note: boolean };
const COINS: Money[] = [
  { value: 1, note: false },
  { value: 2, note: false },
  { value: 5, note: false },
  { value: 10, note: false },
];
const NOTES: Money[] = [
  { value: 10, note: true },
  { value: 20, note: true },
];

function MoneyPiece({ m, small }: { m: Money; small?: boolean }) {
  return m.note ? (
    <span className={cn("flex items-center justify-center rounded-md border-2 font-bold text-white shadow", small ? "h-7 w-12 text-xs" : "h-12 w-20 text-base", m.value === 20 ? "border-[#C2410C] bg-[#F97316]" : "border-[#7C2D12] bg-[#A16207]")}>
      ₹{m.value}
    </span>
  ) : (
    <span
      className={cn(
        "flex items-center justify-center rounded-full border-4 font-bold shadow",
        small ? "size-8 border-2 text-[10px]" : "size-14 text-sm",
        m.value === 10 || m.value === 2 ? "border-[#CA8A04] bg-[#FDE047] text-[#713F12]" : "border-[#9CA3AF] bg-[#E5E7EB] text-[#374151]",
      )}
    >
      ₹{m.value}
    </span>
  );
}

// ── Simulation: Clock & Coins Lab ─────────────────────────────────────
export function ClockAndCoins({ onComplete }: ActivityProps) {
  const meta = getActivity("clock-and-coins")!;
  const [hour, setHour] = useState(12);
  const [half, setHalf] = useState(false);
  const [bank, setBank] = useState<Money[]>([]);
  const total = bank.reduce((a, m) => a + m.value, 0);

  return (
    <SimShell
      meta={meta}
      icon={AlarmClock}
      onComplete={onComplete}
      goals={[
        { id: "three", label: "Set the clock to 3 o'clock" },
        { id: "half", label: "Show a half past time" },
        { id: "twenty", label: "Save exactly ₹20" },
        { id: "kinds", label: "Use 3 different coins or notes" },
      ]}
    >
      {(mark) => {
        const setTime = (h: number, isHalf: boolean) => {
          setHour(h);
          setHalf(isHalf);
          if (h === 3 && !isHalf) mark("three");
          if (isHalf) mark("half");
        };
        const add = (m: Money) => {
          const next = [...bank, m];
          setBank(next);
          if (next.reduce((a, x) => a + x.value, 0) === 20) mark("twenty");
          if (new Set(next.map((x) => `${x.value}${x.note}`)).size >= 3) mark("kinds");
        };
        return (
          <div className="grid flex-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-white/90 p-4 shadow-sm ring-1 ring-[#FFEDD5]">
              <p className="text-sm font-bold">Clock</p>
              <Clock hour={hour} minute={half ? 30 : 0} />
              <p className="text-2xl font-bold text-[#C2410C]" role="status">
                {half ? `Half past ${hour}` : `${hour} o'clock`}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => setTime(hour === 1 ? 12 : hour - 1, half)} className="rounded-full bg-[#FFEDD5] px-4 py-2 text-sm font-bold text-[#C2410C]">
                  − 1 hour
                </button>
                <button type="button" onClick={() => setTime(hour === 12 ? 1 : hour + 1, half)} className="rounded-full bg-[#EA580C] px-4 py-2 text-sm font-bold text-white">
                  + 1 hour
                </button>
                <button type="button" onClick={() => setTime(hour, !half)} className="rounded-full bg-white px-4 py-2 text-sm font-bold ring-1 ring-[#FED7AA]">
                  {half ? "o'clock" : "half past"}
                </button>
              </div>
              <p className="text-center text-xs text-[#6B7280]">The short hand shows the hour. The long hand on 12 means o&rsquo;clock; on 6 means half past.</p>
            </div>
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-white/90 p-4 shadow-sm ring-1 ring-[#FFEDD5]">
              <p className="text-sm font-bold">Piggy bank</p>
              <motion.div key={total} initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="flex items-center gap-2 text-3xl" role="status">
                <PiggyBank className="size-9 text-[#DB2777]" aria-hidden />
                <span className="font-bold tabular-nums text-[#C2410C]">₹{total}</span>
              </motion.div>
              <div className="flex min-h-12 flex-wrap justify-center gap-1">
                <AnimatePresence>
                  {bank.map((m, i) => (
                    <motion.span key={i} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                      <MoneyPiece m={m} small />
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {[...COINS, ...NOTES].map((m) => (
                  <motion.button key={`${m.value}${m.note}`} type="button" whileTap={{ scale: 0.9 }} onClick={() => add(m)} aria-label={`Add ${m.value} rupee ${m.note ? "note" : "coin"}`}>
                    <MoneyPiece m={m} />
                  </motion.button>
                ))}
              </div>
              <button type="button" onClick={() => setBank([])} className="rounded-full bg-white px-4 py-2 text-sm font-bold ring-1 ring-[#FED7AA]">
                Empty the bank
              </button>
            </div>
          </div>
        );
      }}
    </SimShell>
  );
}

// ── Game: Mini Market ─────────────────────────────────────────────────
const ITEMS: Thing[] = [
  { icon: Pencil, name: "pencil", color: "#CA8A04" },
  { icon: IceCreamCone, name: "ice cream", color: "#DB2777" },
  { icon: PartyPopper, name: "party popper", color: "#7E22CE" },
  { icon: Notebook, name: "notebook", color: "#2563EB" },
  { icon: Candy, name: "sweet", color: "#EA580C" },
  { icon: CupSoda, name: "juice", color: "#16A34A" },
];

function PayRound({ answer }: { answer: RoundProps["answer"] }) {
  const item = useMemo(() => ({ ...pick(ITEMS), price: rand(3, 18) }), []);
  const [paid, setPaid] = useState<number[]>([]);
  const [done, setDone] = useState(false);
  const sum = paid.reduce((a, b) => a + b, 0);
  const say = `The ${item.name} costs ${item.price} rupees. Tap coins to pay exactly ${item.price} rupees.`;

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5">
      <Prompt say={say}>Pay exactly for the {item.name}</Prompt>
      <div className="flex items-center gap-4 rounded-3xl bg-white/85 px-6 py-4 shadow-sm">
        <ThingTile thing={item} size="lg" />
        <span className="rounded-xl bg-[#FEF3C7] px-4 py-2 text-3xl font-bold text-[#92400E]">₹{item.price}</span>
      </div>
      <p className="text-lg font-semibold">
        You are paying: <span className={cn("tabular-nums", sum > item.price ? "text-[#DC2626]" : "text-[#C2410C]")}>₹{sum}</span>
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {COINS.map((m) => (
          <motion.button key={m.value} type="button" whileTap={{ scale: 0.9 }} disabled={done} onClick={() => setPaid((p) => [...p, m.value])} aria-label={`Add ${m.value} rupee coin`}>
            <MoneyPiece m={m} />
          </motion.button>
        ))}
      </div>
      <div className="flex gap-3">
        <button type="button" disabled={done || paid.length === 0} onClick={() => setPaid([])} className="rounded-full bg-white px-5 py-2.5 font-bold ring-1 ring-[#FED7AA] disabled:opacity-50">
          Take back
        </button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          disabled={done || paid.length === 0}
          onClick={() => {
            setDone(true);
            answer(sum === item.price, `₹${item.price}`);
          }}
          className="rounded-full bg-gradient-to-r from-[#C2410C] to-[#F97316] px-7 py-2.5 font-bold text-white shadow-[0_4px_0_#9A3412] disabled:opacity-50"
        >
          Pay
        </motion.button>
      </div>
    </div>
  );
}

type MarketQ = { say: string; title: string; visual: ReactNode; answer: string; options: string[] };

function makeMarket(kind: number): MarketQ {
  if (kind === 1) {
    const h = rand(1, 12);
    const options = shuffle([...new Set([h, h === 12 ? 1 : h + 1, h <= 2 ? h + 6 : h - 2])]).map((x) => `${x} o'clock`);
    return { say: "What time does the clock show?", title: "What time is it?", visual: <Clock hour={h} size={170} />, answer: `${h} o'clock`, options };
  }
  if (kind === 2) {
    const n = rand(3, 8);
    return {
      say: "How many cubes long is the pencil?",
      title: "How many cubes long is the pencil?",
      visual: (
        <div className="flex flex-col gap-1">
          <div className="flex h-9 items-center" style={{ width: n * 36 }}>
            <div className="h-full flex-1 rounded-l-md bg-[#FACC15] ring-1 ring-[#CA8A04]" />
            <div className="h-0 w-0 border-y-[18px] border-l-[22px] border-y-transparent border-l-[#FDE68A]" />
          </div>
          <div className="flex">
            {Array.from({ length: n }, (_, i) => (
              <span key={i} className="size-9 border border-white bg-[#F97316]" />
            ))}
          </div>
        </div>
      ),
      answer: String(n),
      options: numberChoices(n, 4, 1, 10).map(String),
    };
  }
  if (kind === 3) {
    const friends = rand(2, 4);
    const each = rand(2, 4);
    const total = friends * each;
    return {
      say: `Share ${total} laddoos equally among ${friends} friends. How many does each friend get?`,
      title: `Share ${total} laddoos equally among ${friends} friends. How many each?`,
      visual: (
        <div className="flex flex-col items-center gap-3">
          <div className="flex max-w-md flex-wrap justify-center gap-1.5" role="img" aria-label={`${total} laddoos`}>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className="size-7 rounded-full bg-[#F59E0B] shadow-[inset_-3px_-3px_0_rgba(0,0,0,0.12)]" />
            ))}
          </div>
          <div className="flex gap-3" role="img" aria-label={`${friends} friends`}>
            {Array.from({ length: friends }, (_, i) => (
              <span key={i} className="flex size-12 items-center justify-center rounded-full text-white" style={{ background: ["#EA580C", "#16A34A", "#2563EB", "#DB2777"][i] }}>
                <User className="size-6" />
              </span>
            ))}
          </div>
        </div>
      ),
      answer: String(each),
      options: numberChoices(each, 4, 1, 8).map(String),
    };
  }
  const a = rand(4, 9);
  const b = rand(10 - a, 9);
  return {
    say: `${a} plus ${b}. What is the total?`,
    title: `${a} + ${b} = ?`,
    visual: <p className="text-sm text-[#6B7280]">Tip: make a ten first! {a} + {10 - a} = 10, then add the rest.</p>,
    answer: String(a + b),
    options: numberChoices(a + b, 4, 10, 18).map(String),
  };
}

function QuestionRound({ kind, answer }: { kind: number; answer: RoundProps["answer"] }) {
  const q = useMemo(() => makeMarket(kind), [kind]);
  const { choose, stateFor, locked } = useChoice(q.answer, answer);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5">
      <Prompt say={q.say}>{q.title}</Prompt>
      <div className="flex justify-center rounded-3xl bg-white/85 px-6 py-4 shadow-sm">{q.visual}</div>
      <div className="flex flex-wrap justify-center gap-3">
        {q.options.map((o) => (
          <ChoiceButton key={o} onClick={() => choose(o)} disabled={locked} state={stateFor(o)} className="min-w-20 text-2xl sm:text-2xl">
            {o}
          </ChoiceButton>
        ))}
      </div>
    </div>
  );
}

export function MiniMarket({ onScore }: ActivityProps) {
  return (
    <GameShell meta={getActivity("mini-market")!} icon={ShoppingCart} onScore={onScore}>
      {(ctx) => (ctx.round % 5 === 0 ? <PayRound answer={ctx.answer} /> : <QuestionRound kind={ctx.round % 5} answer={ctx.answer} />)}
    </GameShell>
  );
}
