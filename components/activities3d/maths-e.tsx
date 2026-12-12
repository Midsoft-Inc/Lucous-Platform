"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CircleDot, Dices, Layers, TrendingUp } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { pickOne, rnd, shuffled, type GameConfig, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, type ActivityProps } from "@/components/activities/kit";
import { ValueSlider } from "./games-c";
import { Box, Cone, Cyl, Sph } from "./models";
import { CheckButton, Controls, Floor, Note, Pill, PillRow, Readout, round2 } from "./parts";
import { InfoBar } from "./sims-a";
import { Game3DShell, PromptCard, type GameApi } from "./shell";
import { Burst, C, Label, Scene } from "./three-kit";

type GameProps<E extends GameConfig["engine"]> = { meta: ActivityMeta; config: Extract<GameConfig, { engine: E }>; onScore: ActivityProps["onScore"] };
type SimProps<E extends SimConfig["engine"]> = { meta: ActivityMeta; config: Extract<SimConfig, { engine: E }> } & ActivityProps;
type P2 = [number, number];

function Ln({ a, b, color, w = 0.04 }: { a: P2; b: P2; color: string; w?: number }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < 1e-6) return null;
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.02]} rotation={[0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]}>
      <boxGeometry args={[len, w, 0.02]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Arithmetic progressions: staircases, nth term and sum.
// ═════════════════════════════════════════════════════════════════════
const tn = (a: number, d: number, n: number) => a + (n - 1) * d;
const sn = (a: number, d: number, n: number) => (n / 2) * (2 * a + (n - 1) * d);

function Stairs({ a, d, n, hideLast, mirror }: { a: number; d: number; n: number; hideLast?: boolean; mirror?: boolean }) {
  const top = Math.max(1, ...Array.from({ length: n }, (_, k) => Math.abs(tn(a, d, k + 1))));
  const s = 3 / top;
  const w = Math.min(0.6, 7 / n);
  return (
    <group>
      {Array.from({ length: n }, (_, k) => {
        const v = tn(a, d, k + 1);
        const h = Math.max(0.02, Math.abs(v) * s);
        const last = hideLast && k === n - 1;
        return (
          <group key={k} position={[(k - (n - 1) / 2) * w, 0, 0]}>
            <Box s={[w * 0.92, h, 0.6]} p={[0, v >= 0 ? h / 2 : -h / 2, 0]} c={last ? "#E7E5E4" : v >= 0 ? C.orange : C.red} />
            {mirror && <Box s={[w * 0.92, Math.max(0.02, Math.abs(tn(a, d, n - k)) * s), 0.6]} p={[0, (Math.abs(v) + Math.abs(tn(a, d, n - k))) * s - (Math.abs(tn(a, d, n - k)) * s) / 2, 0]} c={C.sky} />}
            <Label text={last ? "?" : String(v)} width={0.6} height={0.28} position={[0, v >= 0 ? h + 0.22 : 0.2, 0.32]} bg="transparent" fg={C.ink} />
          </group>
        );
      })}
    </group>
  );
}

export function APEngine(props: SimProps<"ap"> | GameProps<"ap">) {
  if (props.config.mode === "sim") return <APSim {...(props as SimProps<"ap">)} />;
  return <APGame {...(props as GameProps<"ap">)} />;
}

function APSim({ meta, onComplete }: SimProps<"ap">) {
  const goals = [
    { id: "up", label: "Build a growing AP (d > 0)" },
    { id: "down", label: "Build a shrinking AP (d < 0)" },
    { id: "t10", label: "Find the 10th term of an AP" },
    { id: "sum", label: "Use the double-staircase trick to find a sum" },
  ];
  return (
    <SimShell meta={meta} icon={TrendingUp} goals={goals} onComplete={onComplete}>
      {(mark) => <APLab mark={mark} />}
    </SimShell>
  );
}

function APLab({ mark }: { mark: (id: string) => void }) {
  const [a, setA] = useState(2);
  const [d, setD] = useState(3);
  const [n, setN] = useState(6);
  const [mirror, setMirror] = useState(false);
  useEffect(() => {
    if (d > 0) mark("up");
    if (d < 0) mark("down");
    if (n === 10) mark("t10");
    if (mirror) mark("sum");
  }, [d, n, mirror, mark]);
  return (
    <>
      <Scene camera={{ position: [0, 3, 9], fov: 45 }} target={[0, 1.6, 0]} bg="#FFF7ED">
        <Floor color="#FED7AA" />
        <Stairs a={a} d={d} n={n} mirror={mirror && a > 0 && tn(a, d, n) > 0} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="First term a" value={a} min={-5} max={10} onChange={setA} />
        <ValueSlider label="Common difference d" value={d} min={-4} max={5} onChange={setD} />
        <ValueSlider label="Number of terms n" value={n} min={2} max={12} onChange={setN} />
        <div className="flex flex-wrap items-center gap-2">
          <Pill active={mirror} onClick={() => setMirror((m) => !m)}>
            {mirror ? "Hide the copy" : "Add an upside-down copy"}
          </Pill>
          <Readout label="tₙ = a + (n − 1)d" value={tn(a, d, n)} />
          <Readout label="Sₙ = n/2 [2a + (n − 1)d]" value={sn(a, d, n)} />
        </div>
        <Note>
          {mirror
            ? `Each column of the double staircase is a + l = ${a + tn(a, d, n)} high and there are n = ${n} columns, so twice the sum is ${n} × ${a + tn(a, d, n)}. Hence Sₙ = n(a + l) ÷ 2 = ${sn(a, d, n)}.`
            : "In an arithmetic progression each term is the previous term plus the same common difference d."}
        </Note>
      </InfoBar>
    </>
  );
}

type APRound = { kind: "build" | "term" | "sum"; a: number; d: number; n: number; prompt: string; why: string };
function makeAP(): APRound[] {
  return Array.from({ length: 10 }, (_, i) => {
    const kind = (["build", "term", "sum"] as const)[i % 3];
    const a = rnd(1, 8);
    const d = pickOne([-2, -1, 2, 3, 4, 5]);
    const n = rnd(5, 10);
    if (kind === "build") return { kind, a, d, n: 4, prompt: `Build the AP ${a}, ${a + d}, ${a + 2 * d}, ${a + 3 * d}, …`, why: `a = ${a} and d = ${a + d} − ${a} = ${d}.` };
    if (kind === "term") return { kind, a, d, n, prompt: `AP with a = ${a}, d = ${d}. Find the ${n}th term.`, why: `tₙ = ${a} + (${n} − 1) × ${d} = ${tn(a, d, n)}.` };
    return { kind, a, d, n, prompt: `AP with a = ${a}, d = ${d}. Find the sum of the first ${n} terms.`, why: `Sₙ = ${n}/2 × [2 × ${a} + (${n} − 1) × ${d}] = ${sn(a, d, n)}.` };
  });
}

function APGame({ meta, onScore }: GameProps<"ap">) {
  return (
    <Game3DShell meta={meta} icon={TrendingUp} onScore={onScore}>
      {(api) => <APPlay api={api} />}
    </Game3DShell>
  );
}

function APPlay({ api }: { api: GameApi }) {
  const [rounds] = useState(makeAP);
  const r = rounds[api.round % 10]!;
  const [a, setA] = useState(1);
  const [d, setD] = useState(1);
  const [ans, setAns] = useState(0);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setA(1);
    setD(1);
    setAns(0);
  }, [r]);
  const check = () => {
    if (api.locked) return;
    const ok = r.kind === "build" ? a === r.a && d === r.d : r.kind === "term" ? ans === tn(r.a, r.d, r.n) : ans === sn(r.a, r.d, r.n);
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, r.why);
  };
  return (
    <>
      <Scene camera={{ position: [0, 3, 9], fov: 45 }} target={[0, 1.6, 0]} bg="#FFF7ED" overlay={<PromptCard text={r.prompt} />}>
        <Floor color="#FED7AA" />
        {r.kind === "build" ? <Stairs a={a} d={d} n={4} /> : <Stairs a={r.a} d={r.d} n={r.n} hideLast />}
        <Burst trigger={boom} position={[0, 3, 0]} />
      </Scene>
      <Controls>
        {r.kind === "build" ? (
          <>
            <ValueSlider label="First term a" value={a} min={-5} max={10} onChange={setA} />
            <ValueSlider label="Common difference d" value={d} min={-4} max={5} onChange={setD} />
          </>
        ) : (
          <ValueSlider label={r.kind === "term" ? "nth term" : "Sum"} value={ans} min={-60} max={300} onChange={setAns} />
        )}
        <div className="flex justify-center">
          <CheckButton onClick={check}>Check</CheckButton>
        </div>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Probability: coins and dice experiments; probability puzzles.
// ═════════════════════════════════════════════════════════════════════
export function ProbabilityEngine(props: SimProps<"probability"> | GameProps<"probability">) {
  if (props.config.mode === "sim") return <ProbSim {...(props as SimProps<"probability">)} />;
  return <ProbGame {...(props as GameProps<"probability">)} />;
}

function ProbSim({ meta, onComplete }: SimProps<"probability">) {
  const goals = [
    { id: "flip", label: "Toss a coin at least 100 times" },
    { id: "close", label: "See the experimental probability approach ½" },
    { id: "dice", label: "Roll a die at least 60 times" },
  ];
  return (
    <SimShell meta={meta} icon={Dices} goals={goals} onComplete={onComplete}>
      {(mark) => <ProbLab mark={mark} />}
    </SimShell>
  );
}

function ProbLab({ mark }: { mark: (id: string) => void }) {
  const [tab, setTab] = useState<"coin" | "die">("coin");
  const [coin, setCoin] = useState({ h: 0, t: 0, last: "H" as "H" | "T", spin: 0 });
  const [die, setDie] = useState({ counts: [0, 0, 0, 0, 0, 0], last: 1, spin: 0 });
  const flips = coin.h + coin.t;
  const rolls = die.counts.reduce((s, x) => s + x, 0);
  useEffect(() => {
    if (flips >= 100) mark("flip");
    if (flips >= 100 && Math.abs(coin.h / flips - 0.5) < 0.1) mark("close");
    if (rolls >= 60) mark("dice");
  }, [flips, coin.h, rolls, mark]);
  const toss = (k: number) =>
    setCoin((c) => {
      let { h, t } = c;
      let last: "H" | "T" = c.last;
      for (let i = 0; i < k; i++) {
        last = Math.random() < 0.5 ? "H" : "T";
        if (last === "H") h++;
        else t++;
      }
      return { h, t, last, spin: c.spin + 1 };
    });
  const roll = (k: number) =>
    setDie((d) => {
      const counts = [...d.counts];
      let last = d.last;
      for (let i = 0; i < k; i++) {
        last = rnd(1, 6);
        counts[last - 1] = counts[last - 1]! + 1;
      }
      return { counts, last, spin: d.spin + 1 };
    });
  return (
    <>
      <PillRow className="mb-2">
        <Pill active={tab === "coin"} onClick={() => setTab("coin")}>
          Tossing a coin
        </Pill>
        <Pill active={tab === "die"} onClick={() => setTab("die")}>
          Rolling a die
        </Pill>
      </PillRow>
      <Scene camera={{ position: [0, 2.5, 5], fov: 45 }} target={[0, 0.8, 0]} bg="#F5F3FF">
        <Floor color="#EDE9FE" />
        {tab === "coin" ? <SpinCoin key={coin.spin} face={coin.last} /> : <SpinDie key={die.spin} face={die.last} />}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        {tab === "coin" ? (
          <>
            <PillRow>
              <Pill onClick={() => toss(1)}>Toss once</Pill>
              <Pill onClick={() => toss(10)}>Toss 10 times</Pill>
              <Pill onClick={() => toss(100)}>Toss 100 times</Pill>
            </PillRow>
            <div className="flex flex-wrap gap-2">
              <Readout label="Heads" value={coin.h} />
              <Readout label="Tails" value={coin.t} />
              <Readout label="Experimental P(H)" value={flips ? round2(coin.h / flips) : "–"} />
              <Readout label="Theoretical P(H)" value="1/2 = 0.5" />
            </div>
          </>
        ) : (
          <>
            <PillRow>
              <Pill onClick={() => roll(1)}>Roll once</Pill>
              <Pill onClick={() => roll(10)}>Roll 10 times</Pill>
              <Pill onClick={() => roll(60)}>Roll 60 times</Pill>
            </PillRow>
            <div className="flex h-20 items-end gap-2">
              {die.counts.map((c, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <div className="w-full rounded-t bg-[#8B5CF6]" style={{ height: `${rolls ? (c / Math.max(...die.counts, 1)) * 56 : 2}px` }} />
                  <span className="text-xs font-bold">{i + 1}</span>
                </div>
              ))}
            </div>
            <Readout label="Experimental P(6)" value={rolls ? `${die.counts[5]}/${rolls} = ${round2(die.counts[5]! / rolls)}` : "–"} />
          </>
        )}
        <Note>Probability of an event = favourable outcomes ÷ total outcomes. The more times you repeat an experiment, the closer the experimental probability gets to the theoretical one (½ for heads, ⅙ for each face).</Note>
      </InfoBar>
    </>
  );
}

function SpinCoin({ face }: { face: "H" | "T" }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    if (!ref.current) return;
    t.current = Math.min(1, t.current + dt * 1.8);
    const turns = 4 * Math.PI * (1 - t.current);
    ref.current.rotation.x = (face === "H" ? 0 : Math.PI) + turns;
    ref.current.position.y = 0.6 + Math.sin(t.current * Math.PI) * 1.2;
  });
  return (
    <group ref={ref} position={[0, 0.6, 0]}>
      <Cyl rt={0.6} h={0.08} c="#EAB308" />
      <Label text="H" width={0.6} height={0.6} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg="#78350F" />
      <Label text="T" width={0.6} height={0.6} position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]} bg="transparent" fg="#78350F" />
    </group>
  );
}

function SpinDie({ face }: { face: number }) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    if (!ref.current) return;
    t.current = Math.min(1, t.current + dt * 1.6);
    ref.current.rotation.set((1 - t.current) * 7, (1 - t.current) * 5, 0);
    ref.current.position.y = 0.45 + Math.sin(t.current * Math.PI) * 1;
  });
  return (
    <group ref={ref} position={[0, 0.45, 0]}>
      <Box s={[0.9, 0.9, 0.9]} c="#FFFFFF" />
      <Label text={String(face)} width={0.7} height={0.7} position={[0, 0.46, 0]} rotation={[-Math.PI / 2, 0, 0]} bg="transparent" fg={C.ink} />
      <Label text={String(face)} width={0.7} height={0.7} position={[0, 0, 0.46]} bg="transparent" fg={C.ink} />
    </group>
  );
}

type ProbRound = { kind: "bag" | "count"; prompt: string; num: number; den: number; total?: number; why: string };
function makeProb(): ProbRound[] {
  const counts: Omit<ProbRound, "kind">[] = [
    { prompt: "Rolling one die: how many outcomes give a number greater than 4?", num: 2, den: 6, why: "5 and 6: P = 2/6 = 1/3." },
    { prompt: "Rolling one die: how many outcomes give an even number?", num: 3, den: 6, why: "2, 4, 6: P = 3/6 = 1/2." },
    { prompt: "Tossing two coins: how many outcomes have exactly one head?", num: 2, den: 4, why: "HT and TH out of HH, HT, TH, TT: P = 2/4." },
    { prompt: "Tossing two coins: how many outcomes have at least one head?", num: 3, den: 4, why: "HH, HT, TH: P = 3/4." },
    { prompt: "From a deck of 52 cards, how many cards are kings?", num: 4, den: 52, why: "One king in each suit: P = 4/52 = 1/13." },
    { prompt: "From a deck of 52 cards, how many cards are red kings?", num: 2, den: 52, why: "King of hearts and king of diamonds: P = 2/52." },
    { prompt: "Rolling two dice: how many outcomes give a total of 7?", num: 6, den: 36, why: "(1,6), (2,5), (3,4), (4,3), (5,2), (6,1): P = 6/36 = 1/6." },
    { prompt: "Rolling one die: how many outcomes give a prime number?", num: 3, den: 6, why: "2, 3, 5: P = 3/6 = 1/2." },
  ];
  const bags: Omit<ProbRound, "kind">[] = [
    { prompt: "Fill the bag so that P(red) = 1/4", num: 1, den: 4, why: "For example 1 red and 3 blue, or 2 red and 6 blue." },
    { prompt: "Fill the bag so that P(red) = 2/5", num: 2, den: 5, why: "For example 2 red and 3 blue." },
    { prompt: "Fill the bag so that P(red) = 1/3", num: 1, den: 3, why: "For example 1 red and 2 blue, or 3 red and 6 blue." },
    { prompt: "Fill the bag so that P(red) = 3/4", num: 3, den: 4, why: "For example 3 red and 1 blue." },
  ];
  const cs = shuffled(counts);
  const bs = shuffled(bags);
  return Array.from({ length: 10 }, (_, i) => (i % 3 === 2 ? { kind: "bag" as const, ...bs[i % bs.length]! } : { kind: "count" as const, ...cs[i % cs.length]! }));
}

function ProbGame({ meta, onScore }: GameProps<"probability">) {
  return (
    <Game3DShell meta={meta} icon={Dices} onScore={onScore}>
      {(api) => <ProbPlay api={api} />}
    </Game3DShell>
  );
}

function ProbPlay({ api }: { api: GameApi }) {
  const [rounds] = useState(makeProb);
  const r = rounds[api.round % 10]!;
  const [red, setRed] = useState(1);
  const [blue, setBlue] = useState(1);
  const [fav, setFav] = useState(0);
  const [boom, setBoom] = useState(0);
  useEffect(() => {
    setRed(1);
    setBlue(1);
    setFav(0);
  }, [r]);
  const check = () => {
    if (api.locked) return;
    const ok = r.kind === "bag" ? red + blue > 0 && red * r.den === r.num * (red + blue) : fav === r.num;
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, r.why);
  };
  return (
    <>
      <Scene camera={{ position: [0, 2.6, 5.5], fov: 45 }} target={[0, 1, 0]} bg="#F5F3FF" overlay={<PromptCard text={r.prompt} />}>
        <Floor color="#EDE9FE" />
        {r.kind === "bag" ? (
          <group>
            <mesh position={[0, 1, 0]}>
              <cylinderGeometry args={[1.1, 0.9, 2, 32, 1, true]} />
              <meshStandardMaterial color="#C4B5FD" transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
            {Array.from({ length: red + blue }, (_, i) => (
              <Sph key={i} rad={0.16} p={[((i % 5) - 2) * 0.34, 0.2 + Math.floor(i / 5) * 0.32, ((i * 7) % 3) * 0.2 - 0.2]} c={i < red ? C.red : C.blue} />
            ))}
          </group>
        ) : (
          <group>
            <Box s={[0.9, 0.9, 0.9]} p={[-1, 0.45, 0]} c="#FFFFFF" />
            <Label text="⚄" width={0.7} height={0.7} position={[-1, 0.45, 0.46]} bg="transparent" fg={C.ink} />
            <Cyl rt={0.5} h={0.08} p={[0.6, 0.05, 0.4]} c="#EAB308" />
            <Box s={[0.7, 0.02, 1]} p={[1.6, 0.02, -0.3]} r={[0, 0.3, 0]} c="#F8FAFC" />
            <Label text="K♥" width={0.5} height={0.4} position={[1.6, 0.04, -0.3]} rotation={[-Math.PI / 2, 0, 0.3]} bg="transparent" fg={C.red} />
          </group>
        )}
        <Burst trigger={boom} position={[0, 2, 0]} />
      </Scene>
      <Controls>
        {r.kind === "bag" ? (
          <>
            <ValueSlider label="Red balls" value={red} min={0} max={10} onChange={setRed} />
            <ValueSlider label="Blue balls" value={blue} min={0} max={10} onChange={setBlue} />
            <p className="text-center text-sm">P(red) = {red} / {red + blue}</p>
          </>
        ) : (
          <ValueSlider label="Favourable outcomes" value={fav} min={0} max={r.den} onChange={setFav} format={(v) => `${v} of ${r.den}`} />
        )}
        <div className="flex justify-center">
          <CheckButton onClick={check}>Check</CheckButton>
        </div>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Circle theorems game: angles and tangents.
// ═════════════════════════════════════════════════════════════════════
type CRound = { kind: string; prompt: string; answer: number; why: string; draw: (R: number) => ReactNode; unit?: string; max?: number };
const at = (R: number, a: number): P2 => [R * Math.cos(a), R * Math.sin(a)];
function Pt({ p, label }: { p: P2; label: string }) {
  return (
    <group position={[p[0], p[1], 0.04]}>
      <mesh>
        <circleGeometry args={[0.07, 14]} />
        <meshBasicMaterial color={C.ink} />
      </mesh>
      <Label text={label} width={0.35} height={0.32} position={[p[0] >= 0 ? 0.25 : -0.25, p[1] >= 0 ? 0.22 : -0.22, 0]} bg="transparent" fg={C.ink} />
    </group>
  );
}
function makeCircle(): CRound[] {
  const mk = (i: number): CRound => {
    const k = ["inscribed", "semicircle", "cyclic", "tangent", "alternate", "tangentlen"][i % 6]!;
    if (k === "inscribed") {
      const c = pickOne([60, 80, 100, 120, 140]);
      return { kind: k, prompt: `∠AOB = ${c}° at the centre. Find ∠APB on the circle.`, answer: c / 2, why: `The angle at the circle is half the angle at the centre: ${c}° ÷ 2 = ${c / 2}°.`, draw: (R) => {
        const A = at(R, -Math.PI / 2 - (c * Math.PI) / 360);
        const B = at(R, -Math.PI / 2 + (c * Math.PI) / 360);
        const P = at(R, Math.PI / 2 + 0.4);
        return (<><Ln a={[0, 0]} b={A} color="#94A3B8" /><Ln a={[0, 0]} b={B} color="#94A3B8" /><Ln a={P} b={A} color={C.orange} /><Ln a={P} b={B} color={C.orange} /><Pt p={A} label="A" /><Pt p={B} label="B" /><Pt p={P} label="P" /><Pt p={[0, 0]} label="O" /></>);
      } };
    }
    if (k === "semicircle") return { kind: k, prompt: "AB is a diameter and P is on the circle. Find ∠APB.", answer: 90, why: "The angle in a semicircle is a right angle.", draw: (R) => {
      const A: P2 = [-R, 0];
      const B: P2 = [R, 0];
      const P = at(R, 2.1);
      return (<><Ln a={A} b={B} color="#94A3B8" /><Ln a={P} b={A} color={C.orange} /><Ln a={P} b={B} color={C.orange} /><Pt p={A} label="A" /><Pt p={B} label="B" /><Pt p={P} label="P" /></>);
    } };
    if (k === "cyclic") {
      const x = pickOne([65, 70, 80, 95, 110, 115]);
      return { kind: k, prompt: `ABCD is a cyclic quadrilateral with ∠A = ${x}°. Find ∠C.`, answer: 180 - x, why: `Opposite angles of a cyclic quadrilateral add up to 180°: 180° − ${x}° = ${180 - x}°.`, draw: (R) => {
        const pts = [2.6, 4.0, 5.6, 0.6].map((a) => at(R, a));
        return (<>{pts.map((p, j) => (<Ln key={j} a={p} b={pts[(j + 1) % 4]!} color={C.orange} />))}{pts.map((p, j) => (<Pt key={`p${j}`} p={p} label={"ABCD"[j]!} />))}</>);
      } };
    }
    if (k === "tangent") return { kind: k, prompt: "PT is a tangent at T and O is the centre. Find ∠OTP.", answer: 90, why: "A tangent is perpendicular to the radius at the point of contact.", draw: (R) => {
      const T: P2 = [R, 0];
      return (<><Ln a={[0, 0]} b={T} color="#94A3B8" /><Ln a={[R, -1.8]} b={[R, 1.8]} color={C.orange} /><Pt p={[0, 0]} label="O" /><Pt p={T} label="T" /><Pt p={[R, 1.5]} label="P" /></>);
    } };
    if (k === "alternate") {
      const x = pickOne([40, 50, 55, 60, 65]);
      return { kind: k, prompt: `The angle between tangent TP and chord TA is ${x}°. Find the angle TBA in the alternate segment.`, answer: x, why: `The angle between a tangent and a chord equals the angle in the alternate segment: ${x}°.`, draw: (R) => {
        const T: P2 = [0, -R];
        const A = at(R, -Math.PI / 2 + (2 * x * Math.PI) / 180);
        const B = at(R, 2.4);
        return (<><Ln a={[-2.4, -R]} b={[2.4, -R]} color={C.orange} /><Ln a={T} b={A} color={C.sky} /><Ln a={B} b={T} color="#94A3B8" /><Ln a={B} b={A} color="#94A3B8" /><Pt p={T} label="T" /><Pt p={A} label="A" /><Pt p={B} label="B" /><Pt p={[2.1, -R]} label="P" /></>);
      } };
    }
    const L = pickOne([5, 6, 8, 12]);
    return { kind: k, prompt: `PA and PB are tangents from P. PA = ${L} cm. Find PB.`, answer: L, unit: "cm", max: 20, why: "Tangents drawn from an external point to a circle are equal in length.", draw: (R) => {
      const P: P2 = [0, -R - 2];
      const A = at(R, -Math.PI / 2 - 0.9);
      const B = at(R, -Math.PI / 2 + 0.9);
      return (<><Ln a={P} b={A} color={C.orange} /><Ln a={P} b={B} color={C.orange} /><Pt p={P} label="P" /><Pt p={A} label="A" /><Pt p={B} label="B" /></>);
    } };
  };
  return shuffled(Array.from({ length: 10 }, (_, i) => mk(i)));
}

export function CircleGame({ meta, onScore }: GameProps<"circlegame">) {
  return (
    <Game3DShell meta={meta} icon={CircleDot} onScore={onScore}>
      {(api) => <CirclePlay api={api} />}
    </Game3DShell>
  );
}

function CirclePlay({ api }: { api: GameApi }) {
  const [rounds] = useState(makeCircle);
  const r = rounds[api.round % 10]!;
  const [v, setV] = useState(0);
  const [boom, setBoom] = useState(0);
  useEffect(() => setV(0), [r]);
  const R = 1.8;
  const check = () => {
    if (api.locked) return;
    const ok = v === r.answer;
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, r.why);
  };
  return (
    <>
      <Scene camera={{ position: [0, 0, 7.2], fov: 50 }} target={[0, -0.3, 0]} bg="#FFFFFF" fog={false} overlay={<PromptCard text={r.prompt} />}>
        <group position={[0, -0.4, 0]}>
          <mesh>
            <ringGeometry args={[R - 0.02, R + 0.02, 96]} />
            <meshBasicMaterial color={C.ink} />
          </mesh>
          {r.draw(R)}
        </group>
        <Burst trigger={boom} position={[0, 0, 1]} />
      </Scene>
      <Controls>
        <ValueSlider label={r.unit ? "Length" : "Angle"} value={v} min={0} max={r.max ?? 180} step={r.unit ? 1 : 5} onChange={setV} format={(x) => (r.unit ? `${x} cm` : `${x}°`)} />
        <div className="flex justify-center">
          <CheckButton onClick={check}>Check</CheckButton>
        </div>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Melt and recast: volumes stay the same.
// ═════════════════════════════════════════════════════════════════════
type RecastRound = { prompt: string; answer: number; max: number; why: string; shapes: ("cyl" | "cone" | "sphere" | "hemi" | "cuboid" | "cube")[] };
const RECAST: RecastRound[] = [
  { prompt: "A cylinder (r = 3 cm, h = 10 cm) is recast into cones with the same radius and height. How many cones?", answer: 3, max: 10, why: "V(cone) = ⅓πr²h, so one cylinder makes 3 such cones.", shapes: ["cyl", "cone"] },
  { prompt: "How many spheres of radius 1 cm can be made by melting a sphere of radius 3 cm?", answer: 27, max: 40, why: "Volume scales with r³: (3 ÷ 1)³ = 27.", shapes: ["sphere", "sphere"] },
  { prompt: "A sphere of radius 3 cm is recast into a cylinder of radius 3 cm. Find its height (cm).", answer: 4, max: 20, why: "⁴⁄₃π × 27 = π × 9 × h, so h = 36 ÷ 9 = 4 cm.", shapes: ["sphere", "cyl"] },
  { prompt: "A cuboid 10 cm × 8 cm × 6 cm is cut into cubes of side 2 cm. How many cubes?", answer: 60, max: 100, why: "480 ÷ 8 = 60.", shapes: ["cuboid", "cube"] },
  { prompt: "Water from a cone (r = 6 cm, h = 12 cm) is poured into a cylinder of radius 6 cm. Find the water height (cm).", answer: 4, max: 20, why: "⅓πr² × 12 = πr² × h, so h = 4 cm.", shapes: ["cone", "cyl"] },
  { prompt: "A cone has radius 3 cm and height 4 cm. Find its slant height (cm).", answer: 5, max: 20, why: "l = √(3² + 4²) = 5 cm.", shapes: ["cone"] },
  { prompt: "A hemisphere of radius 6 cm is recast into a cone of radius 6 cm. Find the cone's height (cm).", answer: 12, max: 30, why: "⅔πr³ = ⅓πr²h, so h = 2r = 12 cm.", shapes: ["hemi", "cone"] },
  { prompt: "How many cubes of side 3 cm can be cut from a cube of side 9 cm?", answer: 27, max: 40, why: "(9 ÷ 3)³ = 27.", shapes: ["cube", "cube"] },
];

export function RecastGame({ meta, onScore }: GameProps<"recast">) {
  return (
    <Game3DShell meta={meta} icon={Layers} onScore={onScore}>
      {(api) => <RecastPlay api={api} />}
    </Game3DShell>
  );
}

function RecastPlay({ api }: { api: GameApi }) {
  const [rounds] = useState(() => Array.from({ length: 10 }, (_, i) => shuffled(RECAST)[i % RECAST.length]!));
  const r = rounds[api.round % 10]!;
  const [v, setV] = useState(0);
  const [boom, setBoom] = useState(0);
  useEffect(() => setV(0), [r]);
  const check = () => {
    if (api.locked) return;
    const ok = v === r.answer;
    if (ok) setBoom((b) => b + 1);
    api.answer(ok, r.why);
  };
  const solid = (s: RecastRound["shapes"][number], x: number) => {
    switch (s) {
      case "cyl":
        return <Cyl key={x} rt={0.7} h={1.6} p={[x, 0.8, 0]} c={C.sky} />;
      case "cone":
        return <Cone key={x} rad={0.7} h={1.6} p={[x, 0.8, 0]} c={C.orange} />;
      case "sphere":
        return <Sph key={x} rad={0.75} p={[x, 0.75, 0]} c={C.green} />;
      case "hemi":
        return (
          <mesh key={x} position={[x, 0, 0]}>
            <sphereGeometry args={[0.85, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={C.green} />
          </mesh>
        );
      case "cuboid":
        return <Box key={x} s={[1.5, 1, 1.2]} p={[x, 0.5, 0]} c={C.purple} />;
      case "cube":
        return <Box key={x} s={[0.8, 0.8, 0.8]} p={[x, 0.4, 0]} c={C.pink} />;
    }
  };
  return (
    <>
      <Scene camera={{ position: [0, 2.4, 6], fov: 45 }} target={[0, 0.8, 0]} bg="#F0F9FF" overlay={<PromptCard text={r.prompt} />}>
        <Floor color="#E0F2FE" />
        {r.shapes.map((s, i) => solid(s, r.shapes.length === 1 ? 0 : i === 0 ? -1.4 : 1.4))}
        {r.shapes.length > 1 && <Label text="→" width={0.6} height={0.5} position={[0, 0.9, 0]} bg="transparent" fg={C.ink} />}
        <Burst trigger={boom} position={[0, 2, 0]} />
      </Scene>
      <Controls>
        <ValueSlider label="Answer" value={v} min={0} max={r.max} onChange={setV} />
        <div className="flex justify-center">
          <CheckButton onClick={check}>Check</CheckButton>
        </div>
      </Controls>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Solids lab extras: cones (⅓ of a cylinder) and spheres (⅔ of a cylinder).
// ═════════════════════════════════════════════════════════════════════
export function ConeLab({ mark }: { mark: (id: string) => void }) {
  const [r, setR] = useState(1);
  const [h, setH] = useState(2);
  const [pours, setPours] = useState(0);
  useEffect(() => {
    if (pours >= 3) mark("cone3");
  }, [pours, mark]);
  const l = Math.hypot(r, h);
  const S = 0.8;
  const fill = Math.min(1, pours / 3);
  return (
    <>
      <Scene camera={{ position: [0, 2.4, 6], fov: 45 }} target={[0, 1, 0]} bg="#FFF7ED">
        <Floor color="#FED7AA" />
        <Cone rad={r * S} h={h * S} p={[-1.4, (h * S) / 2, 0]} c={C.orange} seg={32} />
        <mesh position={[1.4, (h * S) / 2, 0]}>
          <cylinderGeometry args={[r * S, r * S, h * S, 32, 1, true]} />
          <meshStandardMaterial color="#E0F2FE" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        {fill > 0 && <Cyl rt={r * S * 0.98} h={h * S * fill} p={[1.4, (h * S * fill) / 2, 0]} c="#38BDF8" />}
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Radius" value={r} min={0.5} max={2} step={0.5} onChange={setR} format={(v) => `${v} cm`} />
        <ValueSlider label="Height" value={h} min={1} max={3} step={0.5} onChange={setH} format={(v) => `${v} cm`} />
        <div className="flex flex-wrap items-center gap-2">
          <Pill onClick={() => setPours((p) => Math.min(3, p + 1))} disabled={pours >= 3}>
            Pour a coneful into the cylinder ({pours}/3)
          </Pill>
          <Pill tone="ink" onClick={() => setPours(0)}>
            Empty
          </Pill>
        </div>
        <div className="flex flex-wrap gap-2">
          <Readout label="Slant height l" value={`√(r² + h²) = ${round2(l)} cm`} />
          <Readout label="Curved area πrl" value={`${round2(Math.PI * r * l)} cm²`} />
          <Readout label="Volume ⅓πr²h" value={`${round2((Math.PI * r * r * h) / 3)} cm³`} />
        </div>
        <Note>Three conefuls exactly fill a cylinder with the same base and height, so the volume of a cone is one third of the cylinder&apos;s: ⅓πr²h.</Note>
      </InfoBar>
    </>
  );
}

export function SphereLab({ mark }: { mark: (id: string) => void }) {
  const [r, setR] = useState(1);
  useEffect(() => {
    mark("sphere");
  }, [mark]);
  const S = 0.9;
  return (
    <>
      <Scene camera={{ position: [0, 2.4, 6], fov: 45 }} target={[0, 1, 0]} bg="#F0FDF4">
        <Floor color="#DCFCE7" />
        <mesh position={[0, r * S, 0]}>
          <cylinderGeometry args={[r * S, r * S, 2 * r * S, 40, 1, true]} />
          <meshStandardMaterial color="#E0F2FE" transparent opacity={0.3} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        <Sph rad={r * S * 0.99} p={[0, r * S, 0]} c={C.green} />
      </Scene>
      <InfoBar className="flex-col items-stretch">
        <ValueSlider label="Radius" value={r} min={0.5} max={1.5} step={0.25} onChange={setR} format={(v) => `${v} cm`} />
        <div className="flex flex-wrap gap-2">
          <Readout label="Surface area 4πr²" value={`${round2(4 * Math.PI * r * r)} cm²`} />
          <Readout label="Volume ⁴⁄₃πr³" value={`${round2((4 / 3) * Math.PI * r ** 3)} cm³`} />
          <Readout label="Cylinder around it (h = 2r)" value={`${round2(2 * Math.PI * r ** 3)} cm³`} />
        </div>
        <Note>A sphere fills exactly two thirds of the cylinder that just fits around it (Archimedes). Its surface area 4πr² equals the cylinder&apos;s curved surface area.</Note>
      </InfoBar>
    </>
  );
}
