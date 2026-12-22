"use client";

import { Suspense, useEffect, useMemo, useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Canvas, useFrame, useThree, type ThreeElements } from "@react-three/fiber";
import { OrbitControls, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { cn } from "@/lib/utils";

export type GroupProps = ThreeElements["group"];

// ── Palette ───────────────────────────────────────────────────────────
export const C = {
  orange: "#F97316",
  orangeDeep: "#EA580C",
  orangeSoft: "#FDBA74",
  peach: "#FFEDD5",
  green: "#22C55E",
  greenDeep: "#15803D",
  greenSoft: "#BBF7D0",
  amber: "#F59E0B",
  yellow: "#FACC15",
  sky: "#38BDF8",
  blue: "#3B82F6",
  red: "#EF4444",
  pink: "#EC4899",
  purple: "#8B5CF6",
  brown: "#92400E",
  wood: "#B45309",
  cream: "#FFF7ED",
  ink: "#1C1917",
  white: "#FFFFFF",
  grey: "#A8A29E",
};
export const BRIGHT = [C.orange, C.green, C.sky, C.pink, C.amber, C.purple, C.red, C.blue];

// ── Text textures ─────────────────────────────────────────────────────
let fontFamily: string | null = null;
function family() {
  if (fontFamily) return fontFamily;
  if (typeof document === "undefined") return "system-ui, sans-serif";
  fontFamily = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";
  return fontFamily;
}

const textureCache = new Map<string, THREE.CanvasTexture>();

/**
 * A texture with centred text on a rounded card, drawn on a 2D canvas so labels
 * render crisply in 3D without loading any font files. Cached by content.
 */
export function textTexture(text: string, opts: { bg?: string; fg?: string; w?: number; h?: number; border?: string; radius?: number } = {}) {
  const { bg = "#FFFFFF", fg = C.ink, w = 512, h = 256, border, radius = 0.18 } = opts;
  const key = [text, bg, fg, w, h, border, radius].join("|");
  const hit = textureCache.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const r = Math.min(w, h) * radius;
  if (bg !== "transparent") {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, r);
    ctx.fill();
  }
  if (border) {
    const bw = Math.min(w, h) * 0.06;
    ctx.strokeStyle = border;
    ctx.lineWidth = bw;
    ctx.beginPath();
    ctx.roundRect(bw / 2, bw / 2, w - bw, h - bw, r);
    ctx.stroke();
  }
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = text.split("\n");
  let size = (h * 0.62) / lines.length;
  const fam = family();
  const fits = () => {
    ctx.font = `700 ${size}px ${fam}`;
    return lines.every((l) => ctx.measureText(l).width <= w * 0.86);
  };
  while (!fits() && size > 10) size -= 2;
  lines.forEach((l, i) => ctx.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.12 + size * 0.04));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

/** A flat label card in 3D. Faces the camera when `billboard`. */
export function Label({
  text,
  width = 1.6,
  height = 0.8,
  bg,
  fg,
  border,
  billboard = false,
  ...props
}: { text: string; width?: number; height?: number; bg?: string; fg?: string; border?: string; billboard?: boolean } & GroupProps) {
  const tex = useMemo(() => textTexture(text, { bg, fg, border, w: 512, h: Math.round((512 * height) / width) }), [text, bg, fg, border, width, height]);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    const g = ref.current;
    if (!billboard || !g?.parent) return;
    // Face the camera in world space, whatever the parent's rotation.
    g.parent.getWorldQuaternion(g.quaternion);
    g.quaternion.invert().multiply(camera.quaternion);
  });
  return (
    <group {...props}>
      <group ref={ref}>
        <mesh>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={tex} transparent toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

/** A rounded block with text on its front and back. */
export function TextBlock({
  text,
  color = C.orange,
  fg = "#FFFFFF",
  size = [1.2, 1.2, 1.2],
  ...props
}: { text: string; color?: string; fg?: string; size?: [number, number, number] } & GroupProps) {
  const [w, h, d] = size;
  return (
    <group {...props}>
      <RoundedBox args={[w, h, d]} radius={Math.min(w, h, d) * 0.14} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.45} />
      </RoundedBox>
      <Label text={text} width={w * 0.86} height={h * 0.86} bg="transparent" fg={fg} position={[0, 0, d / 2 + 0.01]} />
      <Label text={text} width={w * 0.86} height={h * 0.86} bg="transparent" fg={fg} position={[0, 0, -d / 2 - 0.01]} rotation={[0, Math.PI, 0]} />
    </group>
  );
}

/** True on phone-sized screens (client only). */
const isSmallScreen = () => typeof window !== "undefined" && window.innerWidth < 640;

// ── Scene ─────────────────────────────────────────────────────────────
/** The 3D canvas every engine draws in: soft sky, warm lights, shadows. */
export function Scene({
  children,
  camera = { position: [0, 5, 10], fov: 45 },
  bg = "#FFF4E6",
  fog = true,
  controls = false,
  target = [0, 0.5, 0],
  className,
  overlay,
  drag = false,
  fit,
}: {
  children: ReactNode;
  camera?: { position: [number, number, number]; fov?: number };
  bg?: string;
  fog?: boolean;
  controls?: boolean | { minPolar?: number; maxPolar?: number; minDistance?: number; maxDistance?: number };
  target?: [number, number, number];
  className?: string;
  overlay?: ReactNode;
  /** The scene uses its own drag gestures, so the page must not scroll while touching it. */
  drag?: boolean;
  /** Width-to-height ratio the scene was framed for; phones zoom out to keep that width in view. */
  fit?: number;
}) {
  const ctl = typeof controls === "object" ? controls : {};
  return (
    // Phones: the overlay (question card) sits above the scene instead of covering it.
    <div className="relative flex w-full flex-col">
      {/* Phones: "contents" lets the overlay's parts join this column (question card first, controls last). */}
      {overlay && <div className="contents sm:pointer-events-none sm:absolute sm:inset-0 sm:z-10 sm:block">{overlay}</div>}
      <div
        className={cn(
          "relative order-2 h-[380px] w-full select-none overflow-hidden rounded-2xl sm:h-[470px]",
          // Let the page scroll on touch unless the scene needs drag gestures.
          controls || drag ? "touch-none" : "touch-pan-y",
          className,
        )}
        style={{ background: bg }}
      >
        <Canvas
          // Phones: skip shadow maps and cap pixel density so games stay smooth.
          shadows={!isSmallScreen()}
          dpr={isSmallScreen() ? [1, 1.5] : [1, 1.75]}
          camera={{ position: camera.position, fov: camera.fov ?? 45 }}
          onCreated={({ camera: cam }) => cam.lookAt(...target)}
          gl={{ antialias: true, powerPreference: "high-performance" }}
        >
          <color attach="background" args={[bg]} />
          {fog && <fog attach="fog" args={[bg, 22, 48]} />}
          <hemisphereLight args={["#FFFFFF", "#FDBA74", 1.1]} />
          <ambientLight intensity={0.35} />
          <directionalLight
            position={[6, 12, 8]}
            intensity={1.9}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-14}
            shadow-camera-right={14}
            shadow-camera-top={14}
            shadow-camera-bottom={-14}
            shadow-bias={-0.0004}
          />
          <PortraitFov fov={camera.fov ?? 45} designAspect={fit} />
          <Suspense fallback={null}>{children}</Suspense>
          {controls && (
            <OrbitControls
              target={target}
              enablePan={false}
              minPolarAngle={ctl.minPolar ?? 0.35}
              maxPolarAngle={ctl.maxPolar ?? 1.35}
              minDistance={ctl.minDistance ?? 5}
              maxDistance={ctl.maxDistance ?? 18}
              enableDamping
            />
          )}
        </Canvas>
      </div>
    </div>
  );
}

/**
 * Scenes are framed for wide screens. On narrow (phone) canvases, widen the
 * vertical field of view so the same horizontal width stays in view and
 * nothing at the sides is cut off.
 */
function PortraitFov({ fov, designAspect = 1.15 }: { fov: number; designAspect?: number | undefined }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    if (!cam.isPerspectiveCamera || !size.height) return;
    const aspect = size.width / size.height;
    const wanted = size.width < 600 && aspect < designAspect ? (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (designAspect / aspect)) * 180) / Math.PI : fov;
    cam.fov = Math.min(wanted, 95);
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height, fov, designAspect]);
  return null;
}

// ── Scenery ───────────────────────────────────────────────────────────
export function Ground({ color = "#BBF7D0", size = 60, y = 0 }: { color?: string; size?: number; y?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
      <circleGeometry args={[size / 2, 48]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

export function Island({ radius = 6, color = "#86EFAC", side = "#B45309" }: { radius?: number; color?: string; side?: string }) {
  return (
    <group>
      <mesh position={[0, -0.3, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[radius, radius * 0.92, 0.6, 48]} />
        <meshStandardMaterial color={side} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[radius, 48]} />
        <meshStandardMaterial color={color} roughness={1} />
      </mesh>
    </group>
  );
}

export function Cloud(props: GroupProps) {
  const ref = useRef<THREE.Group>(null);
  const speed = useMemo(() => 0.2 + Math.random() * 0.3, []);
  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.position.x += speed * dt;
    if (ref.current.position.x > 16) ref.current.position.x = -16;
  });
  return (
    <group ref={ref} {...props}>
      {[
        [0, 0, 0, 0.9],
        [0.9, 0.1, 0, 0.7],
        [-0.9, 0, 0, 0.65],
        [0.3, 0.45, 0, 0.6],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x!, y!, z!]}>
          <sphereGeometry args={[r!, 16, 12]} />
          <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.35} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

export function Tree({ scale = 1, color = "#22C55E", ...props }: { scale?: number; color?: string } & GroupProps) {
  return (
    <group scale={scale} {...props}>
      <mesh position={[0, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 1.2, 8]} />
        <meshStandardMaterial color={C.brown} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.55, 0]} castShadow>
        <icosahedronGeometry args={[0.75, 0]} />
        <meshStandardMaterial color={color} roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0, 2.15, 0]} castShadow>
        <icosahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial color={color} roughness={0.8} flatShading />
      </mesh>
    </group>
  );
}

// ── Particles ─────────────────────────────────────────────────────────
/** Confetti-like burst of little cubes. Change `trigger` to fire again. */
export function Burst({ trigger, position = [0, 1, 0], colors = BRIGHT }: { trigger: number; position?: [number, number, number]; colors?: string[] }) {
  const group = useRef<THREE.Group>(null);
  const parts = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        color: colors[i % colors.length]!,
        v: new THREE.Vector3((Math.random() - 0.5) * 6, 3 + Math.random() * 4, (Math.random() - 0.5) * 6),
      })),
    [colors],
  );
  const age = useRef(99);
  useEffect(() => {
    if (trigger > 0) age.current = 0;
  }, [trigger]);
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    age.current += dt;
    const t = age.current;
    g.visible = t < 1.2;
    if (!g.visible) return;
    g.children.forEach((c, i) => {
      const p = parts[i]!;
      c.position.set(p.v.x * t, p.v.y * t - 6 * t * t, p.v.z * t);
      c.rotation.x += dt * 6;
      c.rotation.y += dt * 4;
      const s = Math.max(0, 1 - t / 1.2);
      c.scale.setScalar(s);
    });
  });
  return (
    <group ref={group} position={position} visible={false}>
      {parts.map((p, i) => (
        <mesh key={i}>
          <boxGeometry args={[0.14, 0.14, 0.14]} />
          <meshStandardMaterial color={p.color} />
        </mesh>
      ))}
    </group>
  );
}

// ── Input ─────────────────────────────────────────────────────────────
/** Calls `onKey` for arrow / WASD / number keys while mounted. */
export function useKeys(onKey: (key: "left" | "right" | "up" | "down" | number) => void) {
  const ref = useRef(onKey);
  ref.current = onKey;
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      const map: Record<string, "left" | "right" | "up" | "down"> = {
        ArrowLeft: "left",
        a: "left",
        ArrowRight: "right",
        d: "right",
        ArrowUp: "up",
        w: "up",
        ArrowDown: "down",
        s: "down",
      };
      const k = map[e.key];
      if (k) {
        e.preventDefault();
        ref.current(k);
      } else if (/^[1-9]$/.test(e.key)) ref.current(Number(e.key));
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
}

/** Left/right swipe detection on an element. */
export function useSwipe(onSwipe: (dir: "left" | "right" | "up" | "down") => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onPointerDown: (e: ReactPointerEvent) => {
      start.current = { x: e.clientX, y: e.clientY };
    },
    onPointerUp: (e: ReactPointerEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
      if (Math.abs(dx) > Math.abs(dy)) onSwipe(dx > 0 ? "right" : "left");
      else onSwipe(dy > 0 ? "down" : "up");
    },
  };
}

/** Smoothly moves a value toward a target (frame-rate independent). */
export const damp = (current: number, target: number, lambda: number, dt: number) => THREE.MathUtils.damp(current, target, lambda, dt);
