"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ArrowLeft, ArrowRight, Gamepad2 } from "lucide-react";
import type { ActivityMeta } from "@/lib/activities";
import type { GameConfig, Round } from "@/lib/activities3d/types";
import type { ActivityProps } from "@/components/activities/kit";
import { ControlBar, ControlButton, Game3DShell, PromptCard, prepRounds, type GameApi } from "./shell";
import { Burst, C, Cloud, damp, Label, Scene, Tree, useKeys, useSwipe } from "./three-kit";

type Props<E extends GameConfig["engine"]> = { meta: ActivityMeta; config: Extract<GameConfig, { engine: E }>; onScore: ActivityProps["onScore"] };

/** Keeps the latest value in a ref so frame loops never read stale props. */
function useLatest<T>(v: T) {
  const r = useRef(v);
  r.current = v;
  return r;
}

// ═════════════════════════════════════════════════════════════════════
// Lane Runner: run (or row) through the gate with the right answer.
// ═════════════════════════════════════════════════════════════════════
const LANES = [-2.3, 0, 2.3];
const GATE_START = -46;

export function Runner({ meta, config, onScore }: Props<"runner">) {
  return (
    <Game3DShell meta={meta} icon={Gamepad2} onScore={onScore}>
      {(api) => <RunnerPlay api={api} config={config} />}
    </Game3DShell>
  );
}

function RunnerPlay({ api, config }: { api: GameApi; config: Props<"runner">["config"] }) {
  const [rounds] = useState(() => prepRounds(config.rounds, 10, 3));
  const [lane, setLane] = useState(1);
  const r = rounds[Math.min(api.round, rounds.length - 1)]!;
  const move = (d: number) => setLane((l) => Math.max(0, Math.min(2, l + d)));
  useKeys((k) => {
    if (k === "left") move(-1);
    else if (k === "right") move(1);
    else if (typeof k === "number" && k <= 3) setLane(k - 1);
  });
  const swipe = useSwipe((d) => (d === "left" ? move(-1) : d === "right" ? move(1) : undefined));
  const river = config.theme === "river";

  return (
    <div {...swipe}>
      <Scene
        camera={{ position: [0, 3.6, 7.8], fov: 52 }}
        target={[0, 1.2, -8]}
        bg={river ? "#E0F2FE" : "#FFF1E0"}
        overlay={
          <>
            <PromptCard text={r.prompt} />
            <ControlBar>
              <ControlButton label="Move left" onClick={() => move(-1)}>
                <ArrowLeft className="size-5" />
              </ControlButton>
              {r.options.map((o, i) => (
                <ControlButton key={o + i} label={`Lane ${i + 1}: ${o}`} active={lane === i} onClick={() => setLane(i)} className="min-w-16 max-w-28 truncate">
                  {i + 1}
                </ControlButton>
              ))}
              <ControlButton label="Move right" onClick={() => move(1)}>
                <ArrowRight className="size-5" />
              </ControlButton>
            </ControlBar>
          </>
        }
      >
        <RunnerWorld round={api.round} r={r} lane={lane} answer={api.answer} river={river} />
      </Scene>
    </div>
  );
}

function RunnerWorld({ round, r, lane, answer, river }: { round: number; r: Round; lane: number; answer: GameApi["answer"]; river: boolean }) {
  const player = useRef<THREE.Group>(null);
  const gate = useRef<THREE.Group>(null);
  const dashes = useRef<THREE.Group>(null);
  const scenery = useRef<THREE.Group>(null);
  const z = useRef(GATE_START);
  const done = useRef(false);
  const [result, setResult] = useState<{ chosen: number; correct: boolean } | null>(null);
  const [boom, setBoom] = useState(0);
  const laneRef = useLatest(lane);
  const rRef = useLatest(r);
  const answerRef = useLatest(answer);

  useEffect(() => {
    z.current = round === 0 ? GATE_START - 8 : GATE_START;
    done.current = false;
    setResult(null);
  }, [round]);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const speed = 8.5;
    if (player.current) {
      player.current.position.x = damp(player.current.position.x, LANES[laneRef.current]!, 10, dt);
      player.current.position.y = river ? Math.sin(t * 3) * 0.06 : Math.abs(Math.sin(t * 9)) * 0.22;
      player.current.rotation.z = river ? Math.sin(t * 2) * 0.05 : 0;
    }
    if (dashes.current) dashes.current.position.z = (t * speed) % 4;
    if (scenery.current) scenery.current.position.z = (t * speed) % 12;
    z.current += speed * dt;
    if (gate.current) {
      gate.current.position.z = z.current;
      gate.current.visible = z.current < 9;
    }
    if (!done.current && z.current >= 0) {
      done.current = true;
      const chosen = laneRef.current;
      const cur = rRef.current;
      const correct = cur.options[chosen] === cur.answer;
      setResult({ chosen, correct });
      if (correct) setBoom((b) => b + 1);
      answerRef.current(correct, `The answer is ${cur.answer}`);
    }
  });

  const ground = river ? "#38BDF8" : "#57534E";
  return (
    <group>
      {/* Ground and track */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -20]} receiveShadow>
        <planeGeometry args={[80, 90]} />
        <meshStandardMaterial color={river ? "#86EFAC" : "#86EFAC"} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]} receiveShadow>
        <planeGeometry args={[7.6, 90]} />
        <meshStandardMaterial color={ground} roughness={river ? 0.2 : 0.9} metalness={river ? 0.1 : 0} />
      </mesh>
      <group ref={dashes}>
        {Array.from({ length: 16 }, (_, i) => (
          <group key={i} position={[0, 0.01, -i * 4]}>
            {[-1.15, 1.15].map((x) => (
              <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0, 0]}>
                <planeGeometry args={[0.12, 1.6]} />
                <meshBasicMaterial color={river ? "#E0F2FE" : "#FDE68A"} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      <group ref={scenery}>
        {Array.from({ length: 8 }, (_, i) => (
          <group key={i}>
            <Tree position={[-5.4, 0, -i * 12]} scale={1.3} />
            <Tree position={[5.6, 0, -i * 12 - 6]} scale={1.1} color="#16A34A" />
          </group>
        ))}
      </group>
      <Cloud position={[-6, 7, -20]} />
      <Cloud position={[5, 8, -26]} />

      {/* Player */}
      <group ref={player} position={[0, 0, 0]}>
        {river ? (
          <group>
            <mesh position={[0, 0.25, 0]} castShadow>
              <boxGeometry args={[1, 0.35, 1.8]} />
              <meshStandardMaterial color={C.wood} />
            </mesh>
            <mesh position={[0, 0.75, 0.2]} castShadow>
              <sphereGeometry args={[0.32, 20, 16]} />
              <meshStandardMaterial color={C.orange} />
            </mesh>
            <mesh position={[0, 1.2, 0.2]} castShadow>
              <sphereGeometry args={[0.22, 20, 16]} />
              <meshStandardMaterial color="#D6A274" />
            </mesh>
          </group>
        ) : (
          <group>
            <mesh position={[0, 0.55, 0]} castShadow>
              <capsuleGeometry args={[0.34, 0.4, 8, 16]} />
              <meshStandardMaterial color={C.orange} roughness={0.4} />
            </mesh>
            <mesh position={[0, 1.25, 0]} castShadow>
              <sphereGeometry args={[0.3, 24, 18]} />
              <meshStandardMaterial color="#D6A274" />
            </mesh>
            <mesh position={[0, 1.42, 0]} castShadow>
              <sphereGeometry args={[0.31, 24, 18, 0, Math.PI * 2, 0, Math.PI / 2.4]} />
              <meshStandardMaterial color={C.ink} />
            </mesh>
            <mesh position={[0, 0.95, 0.3]} castShadow>
              <boxGeometry args={[0.5, 0.45, 0.2]} />
              <meshStandardMaterial color={C.green} />
            </mesh>
          </group>
        )}
      </group>

      {/* Gate with three answer arches */}
      <group ref={gate} position={[0, 0, GATE_START]}>
        {r.options.map((o, i) => {
          const isAnswer = o === r.answer;
          const color = result ? (isAnswer ? C.green : result.chosen === i ? C.red : "#D6D3D1") : [C.orange, C.sky, C.pink][i]!;
          return (
            <group key={`${round}-${i}`} position={[LANES[i]!, 0, 0]}>
              {[-0.95, 0.95].map((x) => (
                <mesh key={x} position={[x, 1.2, 0]} castShadow>
                  <boxGeometry args={[0.18, 2.4, 0.18]} />
                  <meshStandardMaterial color={color} />
                </mesh>
              ))}
              <mesh position={[0, 2.45, 0]} castShadow>
                <boxGeometry args={[2.1, 0.22, 0.22]} />
                <meshStandardMaterial color={color} />
              </mesh>
              <Label text={o} width={2} height={0.95} position={[0, 3.15, 0]} border={color} />
            </group>
          );
        })}
      </group>
      <Burst trigger={boom} position={[0, 1.5, -0.5]} />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Fruit Catch: move the basket under the fruit with the right answer.
// ═════════════════════════════════════════════════════════════════════
const CATCH_X = [-2.7, 0, 2.7];
const FRUIT_COLORS = [C.orange, C.red, C.amber];

export function Catch({ meta, config, onScore }: Props<"catch">) {
  return (
    <Game3DShell meta={meta} icon={Gamepad2} onScore={onScore}>
      {(api) => <CatchPlay api={api} config={config} />}
    </Game3DShell>
  );
}

function CatchPlay({ api, config }: { api: GameApi; config: Props<"catch">["config"] }) {
  const [rounds] = useState(() => prepRounds(config.rounds, 10, 3));
  const [lane, setLane] = useState(1);
  const r = rounds[Math.min(api.round, rounds.length - 1)]!;
  const move = (d: number) => setLane((l) => Math.max(0, Math.min(2, l + d)));
  useKeys((k) => {
    if (k === "left") move(-1);
    else if (k === "right") move(1);
    else if (typeof k === "number" && k <= 3) setLane(k - 1);
  });
  const drag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.buttons === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const f = (e.clientX - rect.left) / rect.width;
    setLane(f < 0.36 ? 0 : f > 0.64 ? 2 : 1);
  };

  return (
    <div onPointerMove={drag} onPointerDown={drag}>
      <Scene
        camera={{ position: [0, 3.4, 10], fov: 48 }}
        target={[0, 2.6, 0]}
        bg="#ECFCCB"
        overlay={
          <>
            <PromptCard text={r.prompt} />
            <ControlBar>
              <ControlButton label="Move left" onClick={() => move(-1)}>
                <ArrowLeft className="size-5" />
              </ControlButton>
              <ControlButton label="Move right" onClick={() => move(1)}>
                <ArrowRight className="size-5" />
              </ControlButton>
            </ControlBar>
          </>
        }
      >
        <CatchWorld round={api.round} r={r} lane={lane} answer={api.answer} />
      </Scene>
    </div>
  );
}

function CatchWorld({ round, r, lane, answer }: { round: number; r: Round; lane: number; answer: GameApi["answer"] }) {
  const basket = useRef<THREE.Group>(null);
  const fruits = useRef<(THREE.Group | null)[]>([]);
  const y = useRef(9);
  const done = useRef(false);
  const caughtLane = useRef(-1);
  const [result, setResult] = useState<{ chosen: number; correct: boolean } | null>(null);
  const [boom, setBoom] = useState(0);
  const laneRef = useLatest(lane);
  const rRef = useLatest(r);
  const answerRef = useLatest(answer);

  useEffect(() => {
    y.current = round === 0 ? 10.5 : 9;
    done.current = false;
    caughtLane.current = -1;
    setResult(null);
  }, [round]);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (basket.current) basket.current.position.x = damp(basket.current.position.x, CATCH_X[laneRef.current]!, 12, dt);
    y.current -= (done.current ? 3.5 : 1.45) * dt;
    fruits.current.forEach((f, i) => {
      if (!f) return;
      if (done.current && i === caughtLane.current) {
        f.position.y = damp(f.position.y, 0.65, 8, dt);
        f.position.x = basket.current?.position.x ?? f.position.x;
        f.scale.setScalar(damp(f.scale.x, 0.6, 6, dt));
      } else {
        f.position.y = Math.max(0.35, y.current + Math.sin(t * 2 + i) * 0.06);
        f.rotation.y = Math.sin(t * 1.5 + i) * 0.4;
      }
    });
    if (!done.current && y.current <= 1.05) {
      done.current = true;
      const chosen = laneRef.current;
      caughtLane.current = chosen;
      const cur = rRef.current;
      const correct = cur.options[chosen] === cur.answer;
      setResult({ chosen, correct });
      if (correct) setBoom((b) => b + 1);
      answerRef.current(correct, `The answer is ${cur.answer}`);
    }
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[30, 48]} />
        <meshStandardMaterial color="#86EFAC" roughness={1} />
      </mesh>
      <Tree position={[-6.5, 0, -4]} scale={2.4} />
      <Tree position={[6.5, 0, -4]} scale={2.2} color="#16A34A" />
      <Tree position={[0, 0, -9]} scale={2.8} />
      <Tree position={[-3.5, 0, -10]} scale={2} color="#16A34A" />
      <Tree position={[3.8, 0, -11]} scale={2.1} />
      <Cloud position={[-5, 8.5, -8]} />
      <Cloud position={[6, 9, -10]} />

      {/* Basket */}
      <group ref={basket} position={[0, 0, 0]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <cylinderGeometry args={[0.95, 0.7, 0.9, 24, 1, true]} />
          <meshStandardMaterial color={C.wood} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.7, 0.7, 0.05, 24]} />
          <meshStandardMaterial color="#78350F" />
        </mesh>
        <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.95, 0.06, 8, 32]} />
          <meshStandardMaterial color="#92400E" />
        </mesh>
      </group>

      {/* Falling fruit with answers */}
      {r.options.map((o, i) => {
        const isAnswer = o === r.answer;
        const border = result ? (isAnswer ? C.green : result.chosen === i ? C.red : "#D6D3D1") : FRUIT_COLORS[i]!;
        return (
          <group
            key={`${round}-${i}`}
            ref={(el) => {
              fruits.current[i] = el;
            }}
            position={[CATCH_X[i]!, 9, 0]}
          >
            <mesh castShadow>
              <sphereGeometry args={[0.42, 24, 18]} />
              <meshStandardMaterial color={FRUIT_COLORS[i]} roughness={0.35} />
            </mesh>
            <mesh position={[0.08, 0.48, 0]}>
              <sphereGeometry args={[0.12, 12, 8]} />
              <meshStandardMaterial color={C.green} />
            </mesh>
            <Label text={o} width={1.9} height={0.8} position={[0, 0.95, 0.1]} border={border} />
          </group>
        );
      })}
      <Burst trigger={boom} position={[CATCH_X[lane] ?? 0, 1.2, 0]} />
    </group>
  );
}

// ═════════════════════════════════════════════════════════════════════
// Shooter: tap the balloon / fish / planet with the right answer.
// ═════════════════════════════════════════════════════════════════════
const THEME = {
  balloons: { bg: "#E0F2FE", colors: [C.orange, C.green, C.pink, C.purple], camera: [0, 2, 10] as [number, number, number], target: [0, 2.3, 0] as [number, number, number] },
  fish: { bg: "#CFFAFE", colors: [C.orange, C.amber, C.pink, C.red], camera: [0, 7.5, 7.5] as [number, number, number], target: [0, 0, 0] as [number, number, number] },
  space: { bg: "#1E1B4B", colors: [C.orange, C.green, C.sky, C.pink], camera: [0, 2, 10] as [number, number, number], target: [0, 2, 0] as [number, number, number] },
};

export function Shooter({ meta, config, onScore }: Props<"shooter">) {
  return (
    <Game3DShell meta={meta} icon={Gamepad2} onScore={onScore}>
      {(api) => <ShooterPlay api={api} config={config} />}
    </Game3DShell>
  );
}

function ShooterPlay({ api, config }: { api: GameApi; config: Props<"shooter">["config"] }) {
  const [rounds] = useState(() => prepRounds(config.rounds, 10, 4));
  const r = rounds[Math.min(api.round, rounds.length - 1)]!;
  const [shot, setShot] = useState<{ round: number; i: number } | null>(null);
  const fire = (i: number) => {
    if (api.locked || (shot && shot.round === api.round) || i >= r.options.length) return;
    setShot({ round: api.round, i });
  };
  useKeys((k) => {
    if (typeof k === "number") fire(k - 1);
  });
  const th = THEME[config.theme];
  return (
    <Scene camera={{ position: th.camera, fov: 48 }} target={th.target} bg={th.bg} fog={config.theme !== "space"} overlay={<PromptCard text={r.prompt} />}>
      <ShooterWorld
        theme={config.theme}
        round={api.round}
        r={r}
        chosen={shot && shot.round === api.round ? shot.i : null}
        onFire={fire}
        answer={api.answer}
      />
    </Scene>
  );
}

function ShooterWorld({
  theme,
  round,
  r,
  chosen,
  onFire,
  answer,
}: {
  theme: "balloons" | "fish" | "space";
  round: number;
  r: Round;
  chosen: number | null;
  onFire: (i: number) => void;
  answer: GameApi["answer"];
}) {
  const th = THEME[theme];
  const targets = useRef<(THREE.Group | null)[]>([]);
  const dart = useRef<THREE.Mesh>(null);
  const progress = useRef(0);
  const resolved = useRef(false);
  const [hit, setHit] = useState<boolean | null>(null);
  const [boom, setBoom] = useState(0);
  const [boomAt, setBoomAt] = useState<[number, number, number]>([0, 2, 0]);
  const rRef = useLatest(r);
  const answerRef = useLatest(answer);
  const n = r.options.length;
  const xs = useMemo(() => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * (theme === "fish" ? 2.3 : 2.5)), [n, theme]);
  const start = useMemo<[number, number, number]>(() => (theme === "fish" ? [0, 5, 3] : [0, -1, 7]), [theme]);

  useEffect(() => {
    progress.current = 0;
    resolved.current = false;
    setHit(null);
  }, [round]);
  useEffect(() => {
    if (chosen !== null) progress.current = 0.0001;
  }, [chosen]);

  const basePos = (i: number, t: number): [number, number, number] => {
    if (theme === "fish") {
      const dir = i % 2 ? -1 : 1;
      const x = ((((xs[i]! + t * 0.6 * dir + 6) % 12) + 12) % 12) - 6;
      return [x, 0.3 + Math.sin(t * 2 + i) * 0.1, -2.2 + i * 1.45];
    }
    if (theme === "space") return [xs[i]!, 2.2 + Math.sin(t * 0.8 + i * 1.7) * 0.6, Math.cos(t * 0.6 + i) * 0.6];
    return [xs[i]! + Math.sin(t * 0.7 + i) * 0.25, 2.2 + Math.sin(t * 1.3 + i * 1.3) * 0.45, 0];
  };

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    targets.current.forEach((g, i) => {
      if (!g) return;
      const [x, y, z] = basePos(i, t);
      g.position.set(x, y, z);
      if (theme === "fish") g.rotation.y = i % 2 ? Math.PI : 0;
      const popped = resolved.current && hit && chosen === i;
      const shake = resolved.current && hit === false && chosen === i ? Math.sin(t * 40) * 0.12 : 0;
      g.position.x += shake;
      const pulse = resolved.current && hit === false && rRef.current.options[i] === rRef.current.answer ? 1 + Math.sin(t * 8) * 0.08 : 1;
      g.scale.setScalar(damp(g.scale.x, popped ? 0 : pulse, popped ? 14 : 10, dt));
    });
    const d = dart.current;
    if (d) {
      d.visible = chosen !== null && progress.current > 0 && progress.current < 1;
      if (chosen !== null && progress.current > 0 && progress.current < 1) {
        progress.current = Math.min(1, progress.current + dt * 3.2);
        const target = targets.current[chosen]?.position ?? new THREE.Vector3();
        d.position.set(...start).lerp(target, progress.current);
        d.lookAt(target);
        d.rotateX(Math.PI / 2);
        if (progress.current >= 1 && !resolved.current) {
          resolved.current = true;
          const cur = rRef.current;
          const correct = cur.options[chosen] === cur.answer;
          setHit(correct);
          if (correct) {
            setBoomAt([target.x, target.y, target.z]);
            setBoom((b) => b + 1);
          }
          answerRef.current(correct, `The answer is ${cur.answer}`);
        }
      }
    }
  });

  return (
    <group>
      {theme === "balloons" && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]} receiveShadow>
            <circleGeometry args={[30, 48]} />
            <meshStandardMaterial color="#86EFAC" />
          </mesh>
          <Tree position={[-7, -1.2, -4]} scale={2} />
          <Tree position={[7, -1.2, -5]} scale={2.3} color="#16A34A" />
          <Cloud position={[-4, 6.5, -6]} />
          <Cloud position={[5, 6, -8]} />
        </>
      )}
      {theme === "fish" && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, 0]}>
            <circleGeometry args={[7, 48]} />
            <meshStandardMaterial color="#0EA5E9" transparent opacity={0.85} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.25, 0]}>
            <ringGeometry args={[6.9, 30, 48]} />
            <meshStandardMaterial color="#86EFAC" />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[Math.cos(i) * 6.2, 0.2, Math.sin(i) * 5.6]}>
              <sphereGeometry args={[0.45, 12, 8]} />
              <meshStandardMaterial color={C.grey} flatShading />
            </mesh>
          ))}
        </>
      )}
      {theme === "space" && <Stars />}

      {r.options.map((o, i) => {
        const isAnswer = o === r.answer;
        const border = hit === null ? th.colors[i]! : isAnswer ? C.green : chosen === i ? C.red : "#D6D3D1";
        return (
          <group
            key={`${round}-${i}`}
            ref={(el) => {
              targets.current[i] = el;
            }}
            onClick={(e) => {
              e.stopPropagation();
              onFire(i);
            }}
            onPointerOver={() => (document.body.style.cursor = "pointer")}
            onPointerOut={() => (document.body.style.cursor = "")}
          >
            {theme === "balloons" && (
              <>
                <mesh castShadow scale={[1, 1.18, 1]}>
                  <sphereGeometry args={[0.85, 32, 24]} />
                  <meshStandardMaterial color={th.colors[i]} roughness={0.25} metalness={0.05} />
                </mesh>
                <mesh position={[0, -1.08, 0]}>
                  <coneGeometry args={[0.12, 0.2, 12]} />
                  <meshStandardMaterial color={th.colors[i]} />
                </mesh>
                <mesh position={[0, -1.9, 0]}>
                  <cylinderGeometry args={[0.012, 0.012, 1.5, 4]} />
                  <meshStandardMaterial color="#78716C" />
                </mesh>
              </>
            )}
            {theme === "fish" && (
              <>
                <mesh castShadow scale={[1.5, 0.95, 0.6]}>
                  <sphereGeometry args={[0.5, 24, 16]} />
                  <meshStandardMaterial color={th.colors[i]} roughness={0.35} />
                </mesh>
                <mesh position={[-0.85, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <coneGeometry args={[0.35, 0.5, 4]} />
                  <meshStandardMaterial color={th.colors[i]} />
                </mesh>
                <mesh position={[0.45, 0.15, 0.25]}>
                  <sphereGeometry args={[0.07, 8, 8]} />
                  <meshStandardMaterial color={C.ink} />
                </mesh>
              </>
            )}
            {theme === "space" && (
              <>
                <mesh castShadow>
                  <sphereGeometry args={[0.8, 32, 24]} />
                  <meshStandardMaterial color={th.colors[i]} roughness={0.6} emissive={th.colors[i]} emissiveIntensity={0.15} />
                </mesh>
                <mesh rotation={[Math.PI / 2.4, 0, 0]}>
                  <torusGeometry args={[1.15, 0.06, 8, 48]} />
                  <meshStandardMaterial color="#FDE68A" emissive="#FDE68A" emissiveIntensity={0.3} />
                </mesh>
              </>
            )}
            <Label
              text={o}
              width={2.1}
              height={0.85}
              billboard
              position={theme === "fish" ? [0, 1.05, 0] : theme === "space" ? [0, 1.45, 0] : [0, 0, 1.05]}
              border={border}
            />
          </group>
        );
      })}

      <mesh ref={dart} visible={false}>
        {theme === "fish" ? <torusGeometry args={[0.18, 0.05, 8, 16, Math.PI * 1.4]} /> : <coneGeometry args={[0.12, 0.6, 12]} />}
        <meshStandardMaterial color={theme === "space" ? C.green : C.ink} emissive={theme === "space" ? C.green : "#000000"} emissiveIntensity={0.8} />
      </mesh>
      <Burst trigger={boom} position={boomAt} />
    </group>
  );
}

function Stars() {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pts = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
      pts[i * 3] = (Math.random() - 0.5) * 60;
      pts[i * 3 + 1] = (Math.random() - 0.3) * 30;
      pts[i * 3 + 2] = -5 - Math.random() * 30;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <points geometry={geo}>
      <pointsMaterial color="#FFFFFF" size={0.12} sizeAttenuation />
    </points>
  );
}
