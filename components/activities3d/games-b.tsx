"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Gamepad2 } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import { shuffled, type GameConfig, type StackRound } from "@/lib/activities3d/types";
import type { ActivityProps } from "@/components/activities/kit";
import { ControlBar, ControlButton, Game3DShell, PromptCard, type GameApi } from "./shell";
import { BRIGHT, Burst, C, Cloud, damp, Island, Label, Scene, TextBlock, Tree, useKeys } from "./three-kit";

type Props<E extends GameConfig["engine"]> = { meta: ActivityMeta; config: Extract<GameConfig, { engine: E }>; onScore: ActivityProps["onScore"] };

function useLatest<T>(v: T) {
  const r = useRef(v);
  r.current = v;
  return r;
}

// ═════════════════════════════════════════════════════════════════════
// Sorter: objects roll in on a belt; send each one to the right bin.
// ═════════════════════════════════════════════════════════════════════
const BIN_COLORS = [C.orange, C.green, C.sky, C.pink];

export function Sorter({ meta, config, onScore }: Props<"sorter">) {
  return (
    <Game3DShell meta={meta} icon={Gamepad2} onScore={onScore}>
      {(api) => <SorterPlay api={api} config={config} />}
    </Game3DShell>
  );
}

function SorterPlay({ api, config }: { api: GameApi; config: Props<"sorter">["config"] }) {
  const [items] = useState(() => {
    const list = shuffled(config.items);
    return Array.from({ length: 10 }, (_, i) => list[i % list.length]!);
  });
  const item = items[Math.min(api.round, items.length - 1)]!;
  const [pick, setPick] = useState<{ round: number; bin: number } | null>(null);
  const choose = (bin: number) => {
    if (api.locked || (pick && pick.round === api.round) || bin >= config.bins.length) return;
    setPick({ round: api.round, bin });
  };
  useKeys((k) => {
    if (typeof k === "number") choose(k - 1);
  });
  return (
    <Scene
      camera={{ position: [0, 7.4, 9.2], fov: 46 }}
      target={[0, 0.4, -0.3]}
      bg="#FFF1E0"
      overlay={
        <>
          <PromptCard text={config.prompt} />
          <ControlBar>
            {config.bins.map((b, i) => (
              <ControlButton key={b} label={`Bin ${i + 1}: ${b}`} onClick={() => choose(i)} className="px-4">
                <span className="flex size-5 items-center justify-center rounded-md text-xs text-white" style={{ background: BIN_COLORS[i] }}>
                  {i + 1}
                </span>
                {b}
              </ControlButton>
            ))}
          </ControlBar>
        </>
      }
    >
      <SorterWorld
        round={api.round}
        bins={config.bins}
        item={item}
        chosen={pick && pick.round === api.round ? pick.bin : null}
        onChoose={choose}
        answer={api.answer}
      />
    </Scene>
  );
}

function SorterWorld({
  round,
  bins,
  item,
  chosen,
  onChoose,
  answer,
}: {
  round: number;
  bins: string[];
  item: { label: string; bin: string };
  chosen: number | null;
  onChoose: (i: number) => void;
  answer: GameApi["answer"];
}) {
  const card = useRef<THREE.Group>(null);
  const belt = useRef<THREE.Group>(null);
  const binRefs = useRef<(THREE.Group | null)[]>([]);
  const slide = useRef(0);
  const flight = useRef(0);
  const resolved = useRef(false);
  const [result, setResult] = useState<boolean | null>(null);
  const [boom, setBoom] = useState(0);
  const itemRef = useLatest(item);
  const answerRef = useLatest(answer);
  const xs = useMemo(() => bins.map((_, i) => (i - (bins.length - 1) / 2) * (bins.length > 3 ? 2.6 : 3.1)), [bins]);
  const correctBin = bins.indexOf(item.bin);

  useEffect(() => {
    slide.current = 0;
    flight.current = 0;
    resolved.current = false;
    setResult(null);
  }, [round]);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (belt.current) belt.current.position.x = (t * 1.5) % 1;
    const g = card.current;
    if (!g) return;
    slide.current = Math.min(1, slide.current + dt * 1.1);
    const restX = -8 + 8 * (1 - (1 - slide.current) ** 3);
    const rest = new THREE.Vector3(restX, 1.25 + Math.sin(t * 3) * 0.05, 2.3);
    if (chosen === null) {
      g.position.copy(rest);
      g.scale.setScalar(1);
      g.rotation.set(0, Math.sin(t * 1.5) * 0.12, 0);
    } else {
      flight.current = Math.min(1, flight.current + dt * 1.5);
      const p = flight.current;
      const to = new THREE.Vector3(xs[chosen]!, 1.2, -2);
      g.position.lerpVectors(new THREE.Vector3(0, 1.25, 2.3), to, p);
      g.position.y += Math.sin(Math.PI * p) * 2.6;
      g.rotation.x = p * Math.PI * 2;
      if (p >= 1) {
        g.scale.setScalar(damp(g.scale.x, 0, 8, dt));
        if (!resolved.current) {
          resolved.current = true;
          const correct = bins[chosen] === itemRef.current.bin;
          setResult(correct);
          if (correct) setBoom((b) => b + 1);
          answerRef.current(correct, `${itemRef.current.label} goes in ${itemRef.current.bin}`);
        }
      }
    }
    binRefs.current.forEach((b, i) => {
      if (!b) return;
      const bounce = result !== null && ((result && i === chosen) || (!result && i === correctBin)) ? Math.abs(Math.sin(t * 9)) * 0.25 : 0;
      b.position.y = damp(b.position.y, bounce, 14, dt);
    });
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[30, 48]} />
        <meshStandardMaterial color="#FED7AA" roughness={1} />
      </mesh>
      {/* Conveyor belt */}
      <mesh position={[-4, 0.45, 2.3]} castShadow receiveShadow>
        <boxGeometry args={[9, 0.5, 1.4]} />
        <meshStandardMaterial color="#44403C" />
      </mesh>
      <group ref={belt}>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} position={[-8.2 + i, 0.71, 2.3]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.12, 1.3]} />
            <meshBasicMaterial color="#78716C" />
          </mesh>
        ))}
      </group>
      {[-8, -5, -2].map((x) => (
        <mesh key={x} position={[x, 0.45, 2.3]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 1.5, 16]} />
          <meshStandardMaterial color={C.grey} />
        </mesh>
      ))}

      {/* Bins */}
      {bins.map((b, i) => {
        const color = BIN_COLORS[i]!;
        const glow = result !== null && ((result && i === chosen) || (!result && i === correctBin));
        return (
          <group
            key={b}
            ref={(el) => {
              binRefs.current[i] = el;
            }}
            onClick={(e) => {
              e.stopPropagation();
              onChoose(i);
            }}
            onPointerOver={() => (document.body.style.cursor = "pointer")}
            onPointerOut={() => (document.body.style.cursor = "")}
          >
            <group position={[xs[i]!, 0, -2]}>
              <mesh position={[0, 0.05, 0]} receiveShadow>
                <boxGeometry args={[2.2, 0.1, 1.8]} />
                <meshStandardMaterial color={color} />
              </mesh>
              {(
                [
                  [0, 0.7, 0.9, 2.2, 1.3, 0.1],
                  [0, 0.7, -0.9, 2.2, 1.3, 0.1],
                  [1.1, 0.7, 0, 0.1, 1.3, 1.8],
                  [-1.1, 0.7, 0, 0.1, 1.3, 1.8],
                ] as const
              ).map(([x, y, z, w, h, d], k) => (
                <mesh key={k} position={[x, y, z]} castShadow>
                  <boxGeometry args={[w, h, d]} />
                  <meshStandardMaterial color={glow ? C.green : color} roughness={0.5} />
                </mesh>
              ))}
              <Label text={b} width={2} height={0.75} position={[0, 0.75, 0.97]} border={glow ? C.green : color} />
            </group>
          </group>
        );
      })}

      {/* The object being sorted */}
      <group ref={card} key={round}>
        <TextBlock text={item.label} size={[2.2, 1, 0.35]} color={result === false ? C.red : C.cream} fg={C.ink} />
      </group>
      <Burst trigger={boom} position={[chosen !== null ? xs[chosen]! : 0, 1.4, -2]} />
      <Tree position={[-7, 0, -5]} scale={1.6} />
      <Tree position={[7, 0, -5]} scale={1.8} color="#16A34A" />
      <Cloud position={[-3, 7, -10]} />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Stacker: tap blocks in the right order to fill the slots.
// ═════════════════════════════════════════════════════════════════════
export function Stacker({ meta, config, onScore }: Props<"stacker">) {
  return (
    <Game3DShell meta={meta} icon={Gamepad2} onScore={onScore}>
      {(api) => <StackerPlay api={api} config={config} />}
    </Game3DShell>
  );
}

export type Piece = { id: number; text: string; color: string };

function StackerPlay({ api, config }: { api: GameApi; config: Props<"stacker">["config"] }) {
  const [rounds] = useState<StackRound[]>(() => {
    const list = typeof config.rounds === "function" ? config.rounds() : shuffled(config.rounds);
    return Array.from({ length: 10 }, (_, i) => list[i % list.length]!);
  });
  const r = rounds[Math.min(api.round, rounds.length - 1)]!;
  const pieces = useMemo<Piece[]>(
    () => shuffled([...r.sequence, ...(r.extras ?? [])]).map((text, id) => ({ id, text, color: BRIGHT[id % BRIGHT.length]! })),
    [r],
  );
  const [placed, setPlaced] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const [boom, setBoom] = useState(0);
  const finished = useRef(false);

  useEffect(() => {
    setPlaced([]);
    setWrong(null);
    finished.current = false;
  }, [api.round]);

  const tap = (id: number) => {
    if (api.locked || finished.current || placed.includes(id)) return;
    const expected = r.sequence[placed.length];
    const piece = pieces.find((p) => p.id === id)!;
    if (piece.text === expected) {
      const next = [...placed, id];
      setPlaced(next);
      if (next.length === r.sequence.length) {
        finished.current = true;
        setBoom((b) => b + 1);
        api.answer(true);
      }
      return;
    }
    // Wrong: show the right order and move on.
    finished.current = true;
    setWrong(id);
    const used = new Set(placed);
    const full = [...placed];
    for (const text of r.sequence.slice(placed.length)) {
      const p = pieces.find((q) => q.text === text && !used.has(q.id));
      if (p) {
        used.add(p.id);
        full.push(p.id);
      }
    }
    setTimeout(() => setPlaced(full), 350);
    api.answer(false, `The right order is ${r.sequence.join(", ")}`);
  };
  useKeys((k) => {
    if (typeof k === "number") {
      const p = pieces[k - 1];
      if (p) tap(p.id);
    }
  });

  return (
    <Scene camera={{ position: [0, 6.2, 7.8], fov: 46 }} target={[0, 0.3, -0.4]} bg="#FFF1E0" overlay={<PromptCard text={r.prompt} />}>
      <StackerWorld pieces={pieces} placed={placed} wrong={wrong} slots={r.sequence.length} onTap={tap} />
      <Burst trigger={boom} position={[0, 2, -2.3]} />
    </Scene>
  );
}

export function StackerWorld({ pieces, placed, wrong, slots, onTap }: { pieces: Piece[]; placed: number[]; wrong: number | null; slots: number; onTap: (id: number) => void }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const gap = slots > 6 ? 1.12 : 1.3;
  const shelfGap = pieces.length > 6 ? 1.12 : 1.3;
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    pieces.forEach((p, j) => {
      const g = refs.current[j];
      if (!g) return;
      const k = placed.indexOf(p.id);
      const target =
        k >= 0
          ? new THREE.Vector3((k - (slots - 1) / 2) * gap, 0.95, -2.3)
          : new THREE.Vector3((j - (pieces.length - 1) / 2) * shelfGap, 0.8 + Math.sin(t * 2.4 + j) * 0.12, 1.7);
      g.position.x = damp(g.position.x, target.x, 7, dt);
      g.position.z = damp(g.position.z, target.z, 7, dt);
      const flying = Math.abs(g.position.z - target.z) > 0.3;
      g.position.y = damp(g.position.y, target.y + (flying ? 1.4 : 0), 7, dt);
      g.position.x += wrong === p.id ? Math.sin(t * 40) * 0.05 : 0;
      g.rotation.y = k >= 0 ? damp(g.rotation.y, 0, 6, dt) : Math.sin(t + j) * 0.25;
    });
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[30, 48]} />
        <meshStandardMaterial color="#BBF7D0" roughness={1} />
      </mesh>
      {/* Target platform with slots */}
      <mesh position={[0, 0.2, -2.3]} castShadow receiveShadow>
        <boxGeometry args={[slots * gap + 0.6, 0.4, 1.6]} />
        <meshStandardMaterial color={C.wood} />
      </mesh>
      {Array.from({ length: slots }, (_, k) => (
        <mesh key={k} position={[(k - (slots - 1) / 2) * gap, 0.41, -2.3]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[gap * 0.82, 1.1]} />
          <meshBasicMaterial color={k < placed.length ? C.greenSoft : "#FDE68A"} />
        </mesh>
      ))}
      {Array.from({ length: slots }, (_, k) => (
        <Label key={`n${k}`} text={String(k + 1)} width={0.5} height={0.5} position={[(k - (slots - 1) / 2) * gap, 0.42, -1.25]} rotation={[-Math.PI / 2, 0, 0]} bg={C.orange} fg="#FFFFFF" />
      ))}
      {pieces.map((p, j) => (
        <group
          key={p.id}
          ref={(el) => {
            refs.current[j] = el;
          }}
          position={[(j - (pieces.length - 1) / 2) * shelfGap, 0.8, 1.7]}
          onClick={(e) => {
            e.stopPropagation();
            onTap(p.id);
          }}
          onPointerOver={() => (document.body.style.cursor = "pointer")}
          onPointerOut={() => (document.body.style.cursor = "")}
        >
          <TextBlock text={p.text} color={wrong === p.id ? C.red : p.color} size={[gap * 0.86, 1.05, 0.9]} />
        </group>
      ))}
      <Tree position={[-6.5, 0, -4]} scale={1.7} />
      <Tree position={[6.5, 0, -4.5]} scale={1.9} color="#16A34A" />
      <Cloud position={[-4, 7, -10]} />
      <Cloud position={[5, 6.5, -12]} />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Island Quest: walk the island and collect coins that follow the rule.
// ═════════════════════════════════════════════════════════════════════
const GRID = 7;
const TILE = 1.15;
const toWorld = (i: number) => (i - (GRID - 1) / 2) * TILE;

type Token = { id: number; x: number; z: number; label: string; good: boolean };

export function Quest({ meta, config, onScore }: Props<"quest">) {
  return (
    <Game3DShell meta={meta} icon={Gamepad2} onScore={onScore}>
      {(api) => <QuestPlay api={api} config={config} />}
    </Game3DShell>
  );
}

function QuestPlay({ api, config }: { api: GameApi; config: Props<"quest">["config"] }) {
  const [tokens] = useState<Token[]>(() => {
    const { good, bad } = config.pool();
    const g = shuffled(good);
    const b = shuffled(bad);
    const labels = [...Array.from({ length: 10 }, (_, i) => ({ label: g[i % g.length]!, good: true })), ...Array.from({ length: 7 }, (_, i) => ({ label: b[i % b.length]!, good: false }))];
    const cells = shuffled(Array.from({ length: GRID * GRID }, (_, i) => i).filter((i) => i !== Math.floor((GRID * GRID) / 2)));
    return labels.map((l, id) => ({ id, x: cells[id]! % GRID, z: Math.floor(cells[id]! / GRID), ...l }));
  });
  const [pos, setPos] = useState({ x: 3, z: 3 });
  const [taken, setTaken] = useState<number[]>([]);
  const [boom, setBoom] = useState(0);
  const posRef = useLatest(pos);
  const takenRef = useLatest(taken);

  const step = (dx: number, dz: number) => {
    if (api.locked) return;
    const nx = Math.max(0, Math.min(GRID - 1, posRef.current.x + dx));
    const nz = Math.max(0, Math.min(GRID - 1, posRef.current.z + dz));
    if (nx === posRef.current.x && nz === posRef.current.z) return;
    setPos({ x: nx, z: nz });
    const tok = tokens.find((t) => t.x === nx && t.z === nz && !takenRef.current.includes(t.id));
    if (tok) {
      setTaken((t) => [...t, tok.id]);
      if (tok.good) setBoom((b) => b + 1);
      api.answer(tok.good, `${tok.label} does not follow the rule`);
    }
  };
  const toward = (x: number, z: number) => {
    const dx = x - posRef.current.x;
    const dz = z - posRef.current.z;
    if (dx === 0 && dz === 0) return;
    if (Math.abs(dx) >= Math.abs(dz)) step(Math.sign(dx), 0);
    else step(0, Math.sign(dz));
  };
  useKeys((k) => {
    if (k === "left") step(-1, 0);
    else if (k === "right") step(1, 0);
    else if (k === "up") step(0, -1);
    else if (k === "down") step(0, 1);
  });

  return (
    <Scene
      camera={{ position: [0, 9.5, 8.2], fov: 46 }}
      target={[0, 0, 0.6]}
      bg="#BAE6FD"
      fog={false}
      overlay={
        <>
          <PromptCard text={config.rule} />
          <ControlBar className="justify-end sm:justify-center">
            <div className="grid grid-cols-3 gap-1.5">
              <span />
              <ControlButton label="Move up" onClick={() => step(0, -1)}>
                <ArrowUp className="size-5" />
              </ControlButton>
              <span />
              <ControlButton label="Move left" onClick={() => step(-1, 0)}>
                <ArrowLeft className="size-5" />
              </ControlButton>
              <ControlButton label="Move down" onClick={() => step(0, 1)}>
                <ArrowDown className="size-5" />
              </ControlButton>
              <ControlButton label="Move right" onClick={() => step(1, 0)}>
                <ArrowRight className="size-5" />
              </ControlButton>
            </div>
          </ControlBar>
        </>
      }
    >
      <QuestWorld tokens={tokens} taken={taken} pos={pos} onTile={toward} />
      <Burst trigger={boom} position={[toWorld(pos.x), 1, toWorld(pos.z)]} />
    </Scene>
  );
}

function QuestWorld({ tokens, taken, pos, onTile }: { tokens: Token[]; taken: number[]; pos: { x: number; z: number }; onTile: (x: number, z: number) => void }) {
  const player = useRef<THREE.Group>(null);
  const coins = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const p = player.current;
    if (p) {
      const tx = toWorld(pos.x);
      const tz = toWorld(pos.z);
      p.position.x = damp(p.position.x, tx, 12, dt);
      p.position.z = damp(p.position.z, tz, 12, dt);
      const moving = Math.hypot(p.position.x - tx, p.position.z - tz);
      p.position.y = 0.1 + Math.min(0.5, moving * 1.2) + Math.abs(Math.sin(t * 3)) * 0.05;
      const dx = tx - p.position.x;
      const dz = tz - p.position.z;
      if (moving > 0.05) p.rotation.y = Math.atan2(dx, dz);
    }
    coins.current.forEach((c, i) => {
      if (!c) return;
      const gone = taken.includes(tokens[i]!.id);
      c.scale.setScalar(damp(c.scale.x, gone ? 0 : 1, 10, dt));
      c.position.y = 0.55 + Math.sin(t * 2 + i) * 0.08 + (gone ? 1 : 0);
      c.children[0]!.rotation.y += dt * 2;
    });
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.7, 0]}>
        <circleGeometry args={[40, 48]} />
        <meshStandardMaterial color="#7DD3FC" />
      </mesh>
      <group position={[0, -0.05, 0]}>
        <Island radius={5.8} />
      </group>
      {Array.from({ length: GRID * GRID }, (_, i) => {
        const x = i % GRID;
        const z = Math.floor(i / GRID);
        return (
          <mesh
            key={i}
            position={[toWorld(x), 0.06, toWorld(z)]}
            receiveShadow
            onClick={(e) => {
              e.stopPropagation();
              onTile(x, z);
            }}
          >
            <boxGeometry args={[TILE * 0.94, 0.1, TILE * 0.94]} />
            <meshStandardMaterial color={(x + z) % 2 ? "#BBF7D0" : "#DCFCE7"} />
          </mesh>
        );
      })}
      {tokens.map((tk, i) => (
        <group
          key={tk.id}
          ref={(el) => {
            coins.current[i] = el;
          }}
          position={[toWorld(tk.x), 0.55, toWorld(tk.z)]}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.32, 0.08, 24]} />
            <meshStandardMaterial color={C.yellow} metalness={0.4} roughness={0.3} />
          </mesh>
          <Label text={tk.label} width={1.15} height={0.5} billboard position={[0, 0.62, 0]} border={C.amber} />
        </group>
      ))}
      <group ref={player} position={[toWorld(pos.x), 0.1, toWorld(pos.z)]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <capsuleGeometry args={[0.26, 0.35, 8, 16]} />
          <meshStandardMaterial color={C.orange} />
        </mesh>
        <mesh position={[0, 1, 0]} castShadow>
          <sphereGeometry args={[0.24, 20, 16]} />
          <meshStandardMaterial color="#D6A274" />
        </mesh>
        <mesh position={[0, 1.2, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.38, 0.04, 20]} />
          <meshStandardMaterial color={C.greenDeep} />
        </mesh>
        <mesh position={[0, 1.28, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.22, 0.16, 20]} />
          <meshStandardMaterial color={C.greenDeep} />
        </mesh>
        <mesh position={[0.08, 1.03, 0.21]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color={C.ink} />
        </mesh>
        <mesh position={[-0.08, 1.03, 0.21]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color={C.ink} />
        </mesh>
      </group>
      <Tree position={[0, 0, -5.1]} scale={1.1} />
      <Tree position={[5.1, 0, -0.6]} scale={1.1} color="#16A34A" />
      <Tree position={[-5.1, 0, 0.4]} scale={1} color="#16A34A" />
    </group>
  );
}
