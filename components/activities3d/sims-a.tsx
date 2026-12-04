"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { ArrowRight, Check, Cog, FlaskConical, HelpCircle, RotateCw, Shapes as ShapesIcon, Map as MapIcon, Type, X } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { shuffled, type Hotspot, type SceneName, type SimConfig } from "@/lib/activities3d/types";
import { SimShell, SpeakButton, speak, type ActivityProps } from "@/components/activities/kit";
import { cn } from "@/lib/utils";
import { StackerWorld, type Piece } from "./games-b";
import { Model } from "./models";
import { BRIGHT, Burst, C, Cloud, damp, Label, Scene, textTexture, Tree } from "./three-kit";

type Props<E extends SimConfig["engine"]> = { meta: ActivityMeta; config: Extract<SimConfig, { engine: E }> } & ActivityProps;

/** Info strip shown under a simulation scene. */
export function InfoBar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-white/90 p-3 shadow-sm ring-1 ring-[#FFEDD5]", className)}>{children}</div>;
}

export function Chip({ children, onClick, active, disabled, label }: { children: ReactNode; onClick: () => void; active?: boolean; disabled?: boolean; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm font-bold shadow-[0_3px_0_rgba(154,52,18,0.2)] transition active:translate-y-0.5 disabled:opacity-50",
        active ? "bg-[#EA580C] text-white" : "bg-[#FFF7ED] text-[#1C1917] ring-1 ring-[#FED7AA] hover:bg-[#FFEDD5]",
      )}
    >
      {children}
    </button>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Letters: alphabet cube wall, or a word workshop.
// ═════════════════════════════════════════════════════════════════════
const WORDS: Record<string, string> = {
  A: "Apple", B: "Ball", C: "Cat", D: "Dog", E: "Elephant", F: "Fish", G: "Goat", H: "Hat", I: "Ink", J: "Jug", K: "Kite", L: "Lion", M: "Mango",
  N: "Nest", O: "Owl", P: "Pen", Q: "Queen", R: "Rat", S: "Sun", T: "Tree", U: "Umbrella", V: "Van", W: "Watch", X: "Xylophone", Y: "Yak", Z: "Zebra",
};
const ALPHA = Object.keys(WORDS);
const isVowel = (l: string) => "AEIOU".includes(l);

export function Letters(props: Props<"letters">) {
  const { meta, config, onComplete } = props;
  if (config.mode === "words") return <WordWorkshop {...(props as Props<"letters"> & { config: { mode: "words" } })} />;
  return (
    <SimShell
      meta={meta}
      icon={Type}
      onComplete={onComplete}
      goals={[
        { id: "open", label: "Open 8 letter cubes" },
        { id: "vowels", label: "Find all 5 vowels" },
        { id: "flip", label: "Flip a cube to see its small letter" },
      ]}
    >
      {(mark) => <AlphabetLab mark={mark} />}
    </SimShell>
  );
}

function AlphabetLab({ mark }: { mark: (id: string) => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [opened, setOpened] = useState<string[]>([]);

  const open = (l: string) => {
    setSel(l);
    setFlipped(false);
    speak(`${l}. ${l} for ${WORDS[l]}`);
    const next = opened.includes(l) ? opened : [...opened, l];
    setOpened(next);
    if (next.length >= 8) mark("open");
    if (["A", "E", "I", "O", "U"].every((v) => next.includes(v))) mark("vowels");
  };

  return (
    <>
      <Scene camera={{ position: [0, 2.4, 10], fov: 46 }} target={[0, 2, 0]} bg="#FFF4E6">
        <AlphabetWorld sel={sel} flipped={flipped} opened={opened} onOpen={open} />
      </Scene>
      <InfoBar>
        {sel ? (
          <>
            <p className="mr-auto text-base font-bold">
              <span className="text-2xl text-[#EA580C]">
                {sel} {sel.toLowerCase()}
              </span>{" "}
              · {isVowel(sel) ? "vowel" : "consonant"} · {sel} for {WORDS[sel]}
            </p>
            <SpeakButton text={`${sel}. ${sel} for ${WORDS[sel]}`} className="bg-[#FFEDD5]" />
            <Chip
              onClick={() => {
                setFlipped((f) => !f);
                mark("flip");
              }}
            >
              <RotateCw className="size-4" /> Flip
            </Chip>
          </>
        ) : (
          <p className="text-sm font-medium text-[#57534E]">Tap a cube to open it. Orange cubes are vowels and green cubes are consonants.</p>
        )}
      </InfoBar>
    </>
  );
}

function LetterCube({ front, back, color }: { front: string; back: string; color: string }) {
  const f = useMemo(() => textTexture(front, { bg: "transparent", fg: "#FFFFFF", w: 256, h: 256 }), [front]);
  const b = useMemo(() => textTexture(back, { bg: "transparent", fg: "#FFFFFF", w: 256, h: 256 }), [back]);
  return (
    <group>
      <RoundedBox args={[0.82, 0.82, 0.82]} radius={0.1} smoothness={3} castShadow>
        <meshStandardMaterial color={color} roughness={0.4} />
      </RoundedBox>
      <mesh position={[0, 0, 0.415]}>
        <planeGeometry args={[0.7, 0.7]} />
        <meshBasicMaterial map={f} transparent toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -0.415]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.7, 0.7]} />
        <meshBasicMaterial map={b} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

function AlphabetWorld({ sel, flipped, opened, onOpen }: { sel: string | null; flipped: boolean; opened: string[]; onOpen: (l: string) => void }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const home = (i: number) => {
    const row = Math.floor(i / 7);
    const col = i % 7;
    const inRow = row < 3 ? 7 : 5;
    return new THREE.Vector3((col - (inRow - 1) / 2) * 1.02, 3.9 - row * 1.02, -0.5 + Math.abs(col - 3) * 0.12);
  };
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    ALPHA.forEach((l, i) => {
      const g = refs.current[i];
      if (!g) return;
      const active = sel === l;
      const target = active ? new THREE.Vector3(0, 1.6, 4.2) : home(i);
      g.position.x = damp(g.position.x, target.x, 6, dt);
      g.position.y = damp(g.position.y, target.y + (active ? Math.sin(t * 2) * 0.08 : 0), 6, dt);
      g.position.z = damp(g.position.z, target.z, 6, dt);
      g.scale.setScalar(damp(g.scale.x, active ? 2.1 : 1, 6, dt));
      g.rotation.y = damp(g.rotation.y, active && flipped ? Math.PI : active ? Math.sin(t) * 0.15 : 0, 6, dt);
    });
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[30, 48]} />
        <meshStandardMaterial color="#FED7AA" />
      </mesh>
      <mesh position={[0, 2.4, -1.3]} receiveShadow>
        <boxGeometry args={[8.4, 4.8, 0.3]} />
        <meshStandardMaterial color={C.cream} />
      </mesh>
      {ALPHA.map((l, i) => (
        <group
          key={l}
          ref={(el) => {
            refs.current[i] = el;
          }}
          position={home(i)}
          onClick={(e) => {
            e.stopPropagation();
            onOpen(l);
          }}
          onPointerOver={() => (document.body.style.cursor = "pointer")}
          onPointerOut={() => (document.body.style.cursor = "")}
        >
          <LetterCube front={l} back={l.toLowerCase()} color={isVowel(l) ? C.orange : opened.includes(l) ? C.greenDeep : C.green} />
        </group>
      ))}
      <Tree position={[-5.5, 0, -1]} scale={1.4} />
      <Tree position={[5.5, 0, -1]} scale={1.5} color="#16A34A" />
    </group>
  );
}

function WordWorkshop({ meta, config, onComplete }: Props<"letters"> & { config: { mode: "words" } }) {
  const hasShort = config.words.some((w) => w.word.length === 2);
  return (
    <SimShell
      meta={meta}
      icon={Type}
      onComplete={onComplete}
      goals={[
        { id: "first", label: "Build your first word" },
        ...(hasShort ? [{ id: "short", label: "Build a two-letter word" }] : []),
        { id: "four", label: "Build 4 words" },
      ]}
    >
      {(mark) => <WordBench words={config.words} mark={mark} />}
    </SimShell>
  );
}

function WordBench({ words, mark }: { words: { word: string; hint: string }[]; mark: (id: string) => void }) {
  const [index, setIndex] = useState(0);
  const [placed, setPlaced] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const [built, setBuilt] = useState<string[]>([]);
  const [boom, setBoom] = useState(0);
  const w = words[index % words.length]!;
  const pieces = useMemo<Piece[]>(() => {
    const extra = shuffled("BDFGHKLMNPRT".split("").filter((c) => !w.word.includes(c))).slice(0, 2);
    return shuffled([...w.word.split(""), ...extra]).map((text, id) => ({ id, text, color: BRIGHT[id % BRIGHT.length]! }));
  }, [w]);
  const done = placed.length === w.word.length;

  const tap = (id: number) => {
    if (done || placed.includes(id)) return;
    const p = pieces.find((q) => q.id === id)!;
    if (p.text !== w.word[placed.length]) {
      setWrong(id);
      setTimeout(() => setWrong(null), 500);
      return;
    }
    const next = [...placed, id];
    setPlaced(next);
    if (next.length === w.word.length) {
      setBoom((b) => b + 1);
      speak(`${w.word.split("").join(" ")}. ${w.word}`);
      const list = built.includes(w.word) ? built : [...built, w.word];
      setBuilt(list);
      mark("first");
      if (w.word.length === 2) mark("short");
      if (list.length >= 4) mark("four");
    }
  };
  const nextWord = () => {
    setIndex((i) => i + 1);
    setPlaced([]);
    setWrong(null);
  };

  return (
    <>
      <Scene camera={{ position: [0, 6.2, 7.8], fov: 46 }} target={[0, 0.3, -0.4]} bg="#FFF1E0">
        <StackerWorld pieces={pieces} placed={placed} wrong={wrong} slots={w.word.length} onTap={tap} />
        <Burst trigger={boom} position={[0, 2, -2.3]} />
      </Scene>
      <InfoBar>
        <p className="mr-auto text-sm font-semibold sm:text-base">
          {done ? (
            <>
              <span className="text-xl font-bold text-[#15803D]">{w.word}</span> · {w.hint}
            </>
          ) : (
            <>
              Clue: <span className="font-bold">{w.hint}</span> ({w.word.length} letters)
            </>
          )}
        </p>
        <SpeakButton text={done ? `${w.word}. ${w.hint}` : w.hint} className="bg-[#FFEDD5]" />
        <Chip onClick={nextWord} active={done}>
          Next word <ArrowRight className="size-4" />
        </Chip>
        <span className="w-full text-xs text-[#78716C]">Words built: {built.length ? built.join(", ") : "none yet"}</span>
      </InfoBar>
    </>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Machine: drop a card in, see the transformed card come out.
// ═════════════════════════════════════════════════════════════════════
export function Machine({ meta, config, onComplete }: Props<"machine">) {
  return (
    <SimShell
      meta={meta}
      icon={Cog}
      onComplete={onComplete}
      goals={[
        { id: "first", label: "Feed your first card" },
        { id: "five", label: "Feed 5 different cards" },
        { id: "listen", label: "Listen to a pair" },
      ]}
    >
      {(mark) => <MachineLab config={config} mark={mark} />}
    </SimShell>
  );
}

function MachineLab({ config, mark }: { config: Props<"machine">["config"]; mark: (id: string) => void }) {
  const [current, setCurrent] = useState<{ n: number; pair: [string, string] } | null>(null);
  const [fed, setFed] = useState<string[]>([]);
  const feed = (pair: [string, string]) => {
    setCurrent((c) => ({ n: (c?.n ?? 0) + 1, pair }));
    const next = fed.includes(pair[0]) ? fed : [...fed, pair[0]];
    setFed(next);
    mark("first");
    if (next.length >= 5) mark("five");
  };
  return (
    <>
      <Scene camera={{ position: [0, 3.6, 10], fov: 45 }} target={[0, 1.8, 0]} bg="#FFF4E6">
        <MachineWorld name={config.name} job={current} />
      </Scene>
      <InfoBar>
        <div className="flex w-full flex-wrap gap-2">
          {config.pairs.map((p) => (
            <Chip key={p[0]} onClick={() => feed(p)} active={current?.pair[0] === p[0]}>
              {p[0]}
            </Chip>
          ))}
        </div>
        <p className="mr-auto mt-1 text-sm font-semibold sm:text-base">
          {current ? (
            <>
              <span className="text-[#57534E]">{config.rule}:</span> <span className="font-bold text-[#EA580C]">{current.pair[0]}</span> →{" "}
              <span className="font-bold text-[#15803D]">{current.pair[1]}</span>
            </>
          ) : (
            "Tap a card to drop it into the machine."
          )}
        </p>
        {current && (
          <button
            type="button"
            onClick={() => {
              speak(`${current.pair[0]}. ${current.pair[1]}`);
              mark("listen");
            }}
            className="inline-flex size-9 items-center justify-center rounded-full bg-[#FFEDD5] text-[#C2410C]"
            aria-label="Read the pair aloud"
          >
            <SpeakerGlyph />
          </button>
        )}
      </InfoBar>
    </>
  );
}

function SpeakerGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M19 5a10 10 0 0 1 0 14" />
    </svg>
  );
}

function MachineWorld({ name, job }: { name: string; job: { n: number; pair: [string, string] } | null }) {
  const body = useRef<THREE.Group>(null);
  const gears = useRef<(THREE.Mesh | null)[]>([]);
  const inCard = useRef<THREE.Group>(null);
  const outCard = useRef<THREE.Group>(null);
  const tRef = useRef(99);
  const [boom, setBoom] = useState(0);
  const boomed = useRef(0);
  useEffect(() => {
    if (job) tRef.current = 0;
  }, [job]);
  useFrame((_, dt) => {
    tRef.current += dt;
    const t = tRef.current;
    const working = t > 0.8 && t < 2;
    if (body.current) {
      body.current.position.x = working ? Math.sin(t * 50) * 0.04 : 0;
      body.current.scale.y = damp(body.current.scale.y, working ? 1.04 : 1, 10, dt);
    }
    gears.current.forEach((g, i) => {
      if (g) g.rotation.y += dt * (working ? 8 : 0.6) * (i % 2 ? -1 : 1);
    });
    if (inCard.current) {
      inCard.current.visible = t < 1;
      inCard.current.position.y = t < 0.8 ? 6 - (t / 0.8) * 2.4 : 3.6 - (t - 0.8) * 3;
      inCard.current.position.x = -1.6;
    }
    if (outCard.current) {
      outCard.current.visible = t > 2 && job !== null;
      const p = Math.min(1, Math.max(0, (t - 2) / 0.6));
      outCard.current.position.set(2.2 + p * 1.6, 0.9 - p * 0.3 + Math.sin(Math.PI * p) * 0.5, 0.9);
      if (p >= 1 && job && boomed.current !== job.n) {
        boomed.current = job.n;
        setBoom((b) => b + 1);
      }
    }
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[30, 48]} />
        <meshStandardMaterial color="#FED7AA" />
      </mesh>
      <group ref={body}>
        <RoundedBox args={[4, 3, 2]} radius={0.25} smoothness={3} position={[0, 1.6, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={C.orange} roughness={0.45} />
        </RoundedBox>
        <mesh position={[-1.6, 3.6, 0]} rotation={[Math.PI, 0, 0]} castShadow>
          <coneGeometry args={[0.8, 1, 24, 1, true]} />
          <meshStandardMaterial color={C.amber} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[2.2, 0.7, 0.4]} rotation={[0, 0, -0.5]} castShadow>
          <boxGeometry args={[1.2, 0.12, 1.2]} />
          <meshStandardMaterial color={C.grey} />
        </mesh>
        {[
          [-0.9, 1.5, 0.75],
          [0.35, 1.9, 0.62],
          [1.2, 1.2, 0.6],
        ].map(([x, y, s], i) => (
          <mesh
            key={i}
            ref={(el) => {
              gears.current[i] = el;
            }}
            position={[x!, y!, 1.02]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[s!, s!, 0.12, 10]} />
            <meshStandardMaterial color={i === 1 ? C.green : C.cream} flatShading />
          </mesh>
        ))}
        {[-1.2, -0.6, 0, 0.6, 1.2].map((x, i) => (
          <mesh key={x} position={[x, 2.75, 1.02]}>
            <sphereGeometry args={[0.1, 12, 8]} />
            <meshStandardMaterial color={BRIGHT[i]!} emissive={BRIGHT[i]!} emissiveIntensity={0.6} />
          </mesh>
        ))}
        <Label text={name} width={3.4} height={0.6} position={[0, 3.45, 1.02]} bg={C.ink} fg="#FFFFFF" />
      </group>
      {job && (
        <>
          <group ref={inCard} position={[-1.6, 6, 0]}>
            <Label text={job.pair[0]} width={1.8} height={0.8} border={C.orange} billboard />
          </group>
          <group ref={outCard} visible={false}>
            <Label text={job.pair[1]} width={2} height={0.9} border={C.green} billboard />
          </group>
        </>
      )}
      <Burst trigger={boom} position={[3.8, 1, 0.9]} />
      <Tree position={[-5.5, 0, -2]} scale={1.5} />
      <Tree position={[5.8, 0, -2.5]} scale={1.6} color="#16A34A" />
      <Cloud position={[-3, 6.5, -6]} />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Prepositions: move the ball in, on, under, behind, beside, between.
// ═════════════════════════════════════════════════════════════════════
const PLACES: { word: string; sentence: string; pos: [number, number, number] }[] = [
  { word: "in", sentence: "The ball is in the box.", pos: [-2.4, 0.45, 0.4] },
  { word: "on", sentence: "The ball is on the table.", pos: [2.2, 1.55, 0] },
  { word: "under", sentence: "The ball is under the table.", pos: [2.2, 0.35, 0] },
  { word: "behind", sentence: "The ball is behind the box.", pos: [-2.4, 0.35, -1.3] },
  { word: "in front of", sentence: "The ball is in front of the box.", pos: [-2.4, 0.35, 2.1] },
  { word: "beside", sentence: "The ball is beside the box.", pos: [-4.1, 0.35, 0.4] },
  { word: "between", sentence: "The ball is between the two boxes.", pos: [-1.05, 0.35, 0.4] },
];

export function Prepositions({ meta, onComplete }: Props<"prepositions">) {
  return (
    <SimShell
      meta={meta}
      icon={HelpCircle}
      onComplete={onComplete}
      goals={[
        { id: "a", label: "Try in, on and under" },
        { id: "b", label: "Try behind, in front of and beside" },
        { id: "c", label: "Try between" },
        { id: "quiz", label: "Answer 3 'Where is the ball?' questions" },
      ]}
    >
      {(mark) => <PrepLab mark={mark} />}
    </SimShell>
  );
}

function PrepLab({ mark }: { mark: (id: string) => void }) {
  const [place, setPlace] = useState(PLACES[1]!);
  const [tried, setTried] = useState<string[]>([]);
  const [quiz, setQuiz] = useState<{ answer: string; options: string[]; picked: string | null } | null>(null);
  const [right, setRight] = useState(0);

  const go = (p: (typeof PLACES)[number]) => {
    setQuiz(null);
    setPlace(p);
    speak(p.sentence);
    const t = tried.includes(p.word) ? tried : [...tried, p.word];
    setTried(t);
    if (["in", "on", "under"].every((w) => t.includes(w))) mark("a");
    if (["behind", "in front of", "beside"].every((w) => t.includes(w))) mark("b");
    if (t.includes("between")) mark("c");
  };
  const ask = () => {
    const p = PLACES[Math.floor(Math.random() * PLACES.length)]!;
    setPlace(p);
    setQuiz({ answer: p.word, options: shuffled([p.word, ...shuffled(PLACES.filter((q) => q.word !== p.word)).slice(0, 2).map((q) => q.word)]), picked: null });
    speak("Where is the ball?");
  };
  const pick = (w: string) => {
    if (!quiz || quiz.picked) return;
    setQuiz({ ...quiz, picked: w });
    if (w === quiz.answer) {
      speak(place.sentence);
      const n = right + 1;
      setRight(n);
      if (n >= 3) mark("quiz");
    }
  };

  return (
    <>
      <Scene camera={{ position: [-0.6, 4.4, 8.8], fov: 46 }} target={[-0.6, 0.6, 0]} bg="#FFF4E6">
        <PrepWorld pos={place.pos} glassBox={place.word === "in"} />
      </Scene>
      <InfoBar>
        {quiz ? (
          <>
            <p className="mr-auto text-base font-bold">Where is the ball?</p>
            {quiz.options.map((o) => (
              <Chip key={o} onClick={() => pick(o)} active={quiz.picked === o}>
                {quiz.picked === o && (o === quiz.answer ? <Check className="size-4" /> : <X className="size-4" />)}
                {o}
              </Chip>
            ))}
            {quiz.picked && (
              <Chip onClick={ask}>
                Next question <ArrowRight className="size-4" />
              </Chip>
            )}
          </>
        ) : (
          <>
            <div className="flex w-full flex-wrap gap-2">
              {PLACES.map((p) => (
                <Chip key={p.word} onClick={() => go(p)} active={place.word === p.word}>
                  {p.word}
                </Chip>
              ))}
            </div>
            <p className="mr-auto mt-1 text-base font-bold text-[#C2410C]">{place.sentence}</p>
            <Chip onClick={ask}>
              <HelpCircle className="size-4" /> Quiz me ({right}/3)
            </Chip>
          </>
        )}
      </InfoBar>
    </>
  );
}

function PrepWorld({ pos, glassBox }: { pos: [number, number, number]; glassBox: boolean }) {
  const ball = useRef<THREE.Mesh>(null);
  const from = useRef(new THREE.Vector3(...pos));
  const prog = useRef(1);
  const target = useMemo(() => new THREE.Vector3(...pos), [pos]);
  useEffect(() => {
    if (ball.current) from.current.copy(ball.current.position);
    prog.current = 0;
  }, [target]);
  useFrame((_, dt) => {
    const b = ball.current;
    if (!b) return;
    prog.current = Math.min(1, prog.current + dt * 1.6);
    const p = prog.current;
    const e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
    b.position.lerpVectors(from.current, target, e);
    b.position.y += Math.sin(Math.PI * p) * 1.8;
    b.rotation.z -= dt * (p < 1 ? 8 : 0);
  });
  const boxMat = (
    <meshStandardMaterial color={C.wood} transparent opacity={glassBox ? 0.35 : 1} roughness={0.7} depthWrite={!glassBox} />
  );
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[30, 48]} />
        <meshStandardMaterial color="#FDE68A" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.6, 0.01, 0.3]} receiveShadow>
        <circleGeometry args={[5.6, 48]} />
        <meshStandardMaterial color="#FED7AA" />
      </mesh>
      {/* Box A (open top) */}
      <group position={[-2.4, 0, 0.4]}>
        <mesh position={[0, 0.05, 0]} receiveShadow castShadow>
          <boxGeometry args={[1.4, 0.1, 1.4]} />
          {boxMat}
        </mesh>
        {(
          [
            [0, 0.6, 0.65, 1.4, 1.1, 0.1],
            [0, 0.6, -0.65, 1.4, 1.1, 0.1],
            [0.65, 0.6, 0, 0.1, 1.1, 1.4],
            [-0.65, 0.6, 0, 0.1, 1.1, 1.4],
          ] as const
        ).map(([x, y, z, w, h, d], i) => (
          <mesh key={i} position={[x, y, z]} castShadow>
            <boxGeometry args={[w, h, d]} />
            {boxMat}
          </mesh>
        ))}
      </group>
      {/* Box B */}
      <RoundedBox args={[1.4, 1.1, 1.4]} radius={0.06} position={[0.3, 0.55, 0.4]} castShadow>
        <meshStandardMaterial color={C.sky} />
      </RoundedBox>
      {/* Table */}
      <group position={[2.2, 0, 0]}>
        <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[2, 0.14, 1.4]} />
          <meshStandardMaterial color={C.greenDeep} />
        </mesh>
        {[-0.85, 0.85].flatMap((x) =>
          [-0.55, 0.55].map((z) => (
            <mesh key={`${x}${z}`} position={[x, 0.6, z]} castShadow>
              <boxGeometry args={[0.12, 1.2, 0.12]} />
              <meshStandardMaterial color={C.greenDeep} />
            </mesh>
          )),
        )}
      </group>
      <mesh ref={ball} position={pos} castShadow>
        <sphereGeometry args={[0.32, 28, 20]} />
        <meshStandardMaterial color={C.orange} roughness={0.3} />
      </mesh>
      <Label text="box" width={0.9} height={0.42} position={[-2.4, 1.5, 1.15]} bg={C.ink} fg="#FFFFFF" />
      <Label text="box" width={0.9} height={0.42} position={[0.3, 1.45, 1.15]} bg={C.ink} fg="#FFFFFF" />
      <Label text="table" width={1} height={0.42} position={[2.2, 2.2, 0.75]} bg={C.ink} fg="#FFFFFF" />
      <Tree position={[-5.8, 0, -2.5]} scale={1.4} />
      <Tree position={[5, 0, -3]} scale={1.5} color="#16A34A" />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Explore: a 3D diorama with things to tap and learn about.
// ═════════════════════════════════════════════════════════════════════
const SCENES: Record<SceneName, { ground: string; bg: string; deckY?: number; markerY?: number; icon: typeof MapIcon }> = {
  park: { ground: "#86EFAC", bg: "#E0F2FE", icon: ShapesIcon },
  map: { ground: "#BBF7D0", bg: "#ECFCCB", icon: MapIcon },
  home: { ground: "#FDE68A", bg: "#FFF4E6", icon: ShapesIcon },
  town: { ground: "#D9F99D", bg: "#E0F2FE", icon: ShapesIcon },
  safety: { ground: "#E7E5E4", bg: "#FFF4E6", icon: ShapesIcon },
  farm: { ground: "#BEF264", bg: "#E0F2FE", icon: ShapesIcon },
  computer: { ground: "#FED7AA", bg: "#F5F5F4", deckY: 0.64, markerY: 1.7, icon: FlaskConical },
};

export function Explore({ meta, config, onComplete }: Props<"explore">) {
  const goals = config.hotspots.map((h, i) => ({ id: `h${i}`, label: `Visit the ${h.label === h.label.toUpperCase() ? h.label : h.label.toLowerCase()}` }));
  return (
    <SimShell meta={meta} icon={SCENES[config.scene].icon} onComplete={onComplete} goals={goals}>
      {(mark) => <ExploreLab config={config} mark={mark} />}
    </SimShell>
  );
}

function ExploreLab({ config, mark }: { config: Props<"explore">["config"]; mark: (id: string) => void }) {
  const [sel, setSel] = useState<number | null>(null);
  const [visited, setVisited] = useState<number[]>([]);
  const sc = SCENES[config.scene];
  const select = (i: number) => {
    setSel(i);
    setVisited((v) => (v.includes(i) ? v : [...v, i]));
    mark(`h${i}`);
    speak(`${config.hotspots[i]!.label}. ${config.hotspots[i]!.info}`);
  };
  const h = sel !== null ? config.hotspots[sel] : null;
  const ext = Math.max(4.3, ...config.hotspots.map((p, i) => Math.hypot(...hotspotPos(p, i, config.hotspots.length))));
  return (
    <>
      <Scene
        camera={{ position: [0, 2.2 + ext * 1.05, 3.4 + ext * 1.35], fov: 45 }}
        target={[0, sc.deckY ?? 0.6, 0]}
        bg={sc.bg}
        controls={{ minPolar: 0.4, maxPolar: 1.25, minDistance: 7, maxDistance: 16 }}
      >
        <ExploreWorld scene={config.scene} hotspots={config.hotspots} sel={sel} visited={visited} onSelect={select} />
      </Scene>
      <InfoBar>
        {h ? (
          <>
            <p className="mr-auto text-sm sm:text-base">
              <span className="font-bold text-[#EA580C]">{h.label}:</span> {h.info}
            </p>
            <SpeakButton text={`${h.label}. ${h.info}`} className="bg-[#FFEDD5]" />
          </>
        ) : (
          <p className="text-sm font-medium text-[#57534E]">Tap a thing with an orange marker to learn about it. Drag to turn the scene.</p>
        )}
        <span className="w-full text-xs text-[#78716C]">
          Visited {visited.length} of {config.hotspots.length}
        </span>
      </InfoBar>
    </>
  );
}

function hotspotPos(h: Hotspot, i: number, n: number): [number, number] {
  if (h.pos) return h.pos;
  const a = Math.PI + (i / n) * Math.PI * 2;
  return [Math.cos(a) * 4.3, Math.sin(a) * 2.8];
}

function ExploreWorld({ scene, hotspots, sel, visited, onSelect }: { scene: SceneName; hotspots: Hotspot[]; sel: number | null; visited: number[]; onSelect: (i: number) => void }) {
  const sc = SCENES[scene];
  const deck = sc.deckY ?? 0;
  const mY = sc.markerY ?? 2.3;
  const markers = useRef<(THREE.Group | null)[]>([]);
  const models = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    markers.current.forEach((m, i) => {
      if (!m) return;
      m.position.y = mY + deck + Math.sin(t * 2.5 + i) * 0.12;
      m.rotation.y += dt * 1.5;
    });
    models.current.forEach((m, i) => {
      if (!m) return;
      const active = sel === i;
      m.position.y = deck + (active ? Math.abs(Math.sin(t * 5)) * 0.25 : 0);
      m.scale.setScalar(damp(m.scale.x, active ? 1.25 : 1, 8, dt));
    });
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[40, 48]} />
        <meshStandardMaterial color={sc.ground} roughness={1} />
      </mesh>
      {scene === "park" && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
            <ringGeometry args={[1.6, 2.2, 48]} />
            <meshStandardMaterial color="#FDE68A" />
          </mesh>
          <Model name="flower" position={[0.4, 0, 0.3]} />
          <Model name="flower" position={[-0.5, 0, -0.2]} />
          <Cloud position={[-5, 6.5, -7]} />
          <Cloud position={[5, 7, -9]} />
        </>
      )}
      {scene === "map" && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
            <planeGeometry args={[1, 13]} />
            <meshStandardMaterial color="#D6D3D1" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
            <planeGeometry args={[13, 1]} />
            <meshStandardMaterial color="#D6D3D1" />
          </mesh>
          <Model name="compass" position={[0, 0.02, 0]} />
          {(
            [
              ["N", 0, -6.8],
              ["S", 0, 6.4],
              ["E", 6.8, 0],
              ["W", -6.8, 0],
            ] as const
          ).map(([l, x, z]) => (
            <Label key={l} text={l} width={0.8} height={0.8} position={[x, 0.05, z]} rotation={[-Math.PI / 2, 0, 0]} bg={C.orange} fg="#FFFFFF" />
          ))}
        </>
      )}
      {scene === "farm" && (
        <>
          <Tree position={[-6, 0, -4]} scale={1.6} />
          <Tree position={[6.2, 0, -4]} scale={1.4} color="#16A34A" />
          <Cloud position={[0, 7, -8]} />
        </>
      )}
      {scene === "town" && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
            <ringGeometry args={[2, 2.8, 48]} />
            <meshStandardMaterial color="#D6D3D1" />
          </mesh>
          <Model name="tree" position={[0, 0, 0]} />
          <Cloud position={[-4, 7, -8]} />
        </>
      )}
      {scene === "home" && (
        <>
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.5, 32]} />
            <meshStandardMaterial color={C.orangeSoft} />
          </mesh>
          <mesh position={[0, 1.6, -4.6]} receiveShadow>
            <boxGeometry args={[12, 3.2, 0.2]} />
            <meshStandardMaterial color={C.cream} />
          </mesh>
        </>
      )}
      {scene === "safety" && (
        <mesh position={[0, 1.6, -4.6]} receiveShadow>
          <boxGeometry args={[12, 3.2, 0.2]} />
          <meshStandardMaterial color="#DBEAFE" />
        </mesh>
      )}
      {scene === "computer" && (
        <>
          <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
            <boxGeometry args={[9.2, 0.12, 5]} />
            <meshStandardMaterial color={C.wood} />
          </mesh>
          {[-4.3, 4.3].flatMap((x) =>
            [-2.2, 2.2].map((z) => (
              <mesh key={`${x}${z}`} position={[x, 0.27, z]} castShadow>
                <boxGeometry args={[0.18, 0.55, 0.18]} />
                <meshStandardMaterial color="#78350F" />
              </mesh>
            )),
          )}
          <mesh position={[0, 2.2, -3.2]} receiveShadow>
            <boxGeometry args={[12, 4.4, 0.2]} />
            <meshStandardMaterial color="#E0F2FE" />
          </mesh>
        </>
      )}

      {hotspots.map((h, i) => {
        const [x, z] = hotspotPos(h, i, hotspots.length);
        const y = deck;
        return (
          <group key={h.label} position={[x, 0, z]}>
            <group
              ref={(el) => {
                models.current[i] = el;
              }}
              position={[0, y, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(i);
              }}
              onPointerOver={() => (document.body.style.cursor = "pointer")}
              onPointerOut={() => (document.body.style.cursor = "")}
            >
              <Model name={h.model} />
            </group>
            <group
              ref={(el) => {
                markers.current[i] = el;
              }}
              position={[0, mY + y, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(i);
              }}
            >
              <mesh rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.2, 0.4, 16]} />
                <meshStandardMaterial color={visited.includes(i) ? C.green : C.orange} emissive={visited.includes(i) ? C.green : C.orange} emissiveIntensity={0.4} />
              </mesh>
            </group>
            <Label text={h.label} width={scene === "computer" ? 1.3 : 1.6} height={scene === "computer" ? 0.42 : 0.5} billboard position={[0, mY + 0.6 + y, 0]} border={visited.includes(i) ? C.green : C.orange} />
          </group>
        );
      })}
    </group>
  );
}
