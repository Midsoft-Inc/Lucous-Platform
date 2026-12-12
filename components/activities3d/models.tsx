"use client";

import type { ReactElement } from "react";
import type { ModelName } from "@/lib/activities3d/types";
import { C, Tree, type GroupProps } from "./three-kit";

type V3 = [number, number, number];

const BRIGHT_SAFE = [C.orange, C.green, C.sky];

// ── Primitive helpers ─────────────────────────────────────────────────
export function Box({ s, p = [0, 0, 0], c, r }: { s: V3; p?: V3; c: string; r?: V3 }) {
  return (
    <mesh position={p} rotation={r} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} roughness={0.6} />
    </mesh>
  );
}
export function Cyl({ rt, rb, h, p = [0, 0, 0], c, seg = 20, r }: { rt: number; rb?: number; h: number; p?: V3; c: string; seg?: number; r?: V3 }) {
  return (
    <mesh position={p} rotation={r} castShadow receiveShadow>
      <cylinderGeometry args={[rt, rb ?? rt, h, seg]} />
      <meshStandardMaterial color={c} roughness={0.55} />
    </mesh>
  );
}
export function Sph({ rad, p = [0, 0, 0], c, s }: { rad: number; p?: V3; c: string; s?: V3 }) {
  return (
    <mesh position={p} scale={s} castShadow>
      <sphereGeometry args={[rad, 20, 16]} />
      <meshStandardMaterial color={c} roughness={0.5} />
    </mesh>
  );
}
export function Cone({ rad, h, p = [0, 0, 0], c, seg = 20, r }: { rad: number; h: number; p?: V3; c: string; seg?: number; r?: V3 }) {
  return (
    <mesh position={p} rotation={r} castShadow>
      <coneGeometry args={[rad, h, seg]} />
      <meshStandardMaterial color={c} roughness={0.55} flatShading={seg < 8} />
    </mesh>
  );
}

/** Friendly person: body colour, skin, optional hat. */
export function Person({ shirt, hat, p = [0, 0, 0] }: { shirt: string; hat?: string; p?: V3 }) {
  return (
    <group position={p}>
      <Cyl rt={0.08} h={0.5} p={[-0.1, 0.25, 0]} c="#44403C" />
      <Cyl rt={0.08} h={0.5} p={[0.1, 0.25, 0]} c="#44403C" />
      <Cyl rt={0.22} rb={0.28} h={0.7} p={[0, 0.85, 0]} c={shirt} />
      <Sph rad={0.22} p={[0, 1.38, 0]} c="#D6A274" />
      <Sph rad={0.03} p={[-0.08, 1.42, 0.2]} c={C.ink} />
      <Sph rad={0.03} p={[0.08, 1.42, 0.2]} c={C.ink} />
      {hat && <Cyl rt={0.3} rb={0.3} h={0.05} p={[0, 1.55, 0]} c={hat} />}
      {hat && <Cyl rt={0.16} rb={0.2} h={0.18} p={[0, 1.65, 0]} c={hat} />}
    </group>
  );
}

function House({ wall = C.cream, roof = C.orangeDeep }: { wall?: string; roof?: string }) {
  return (
    <group>
      <Box s={[1.6, 1.1, 1.3]} p={[0, 0.55, 0]} c={wall} />
      <Cone rad={1.25} h={0.8} seg={4} p={[0, 1.5, 0]} r={[0, Math.PI / 4, 0]} c={roof} />
      <Box s={[0.35, 0.6, 0.05]} p={[0, 0.3, 0.66]} c={C.wood} />
      <Box s={[0.3, 0.28, 0.05]} p={[-0.48, 0.65, 0.66]} c={C.sky} />
      <Box s={[0.3, 0.28, 0.05]} p={[0.48, 0.65, 0.66]} c={C.sky} />
    </group>
  );
}

const MODELS: Record<ModelName, () => ReactElement> = {
  tree: () => <Tree />,
  slide: () => (
    <group>
      <Box s={[0.08, 1.4, 0.08]} p={[-0.3, 0.7, -0.6]} c={C.sky} />
      <Box s={[0.08, 1.4, 0.08]} p={[0.3, 0.7, -0.6]} c={C.sky} />
      <Box s={[0.7, 0.08, 0.5]} p={[0, 1.4, -0.6]} c={C.blue} />
      <Box s={[0.6, 0.06, 1.8]} p={[0, 0.75, 0.15]} r={[-0.8, 0, 0]} c={C.yellow} />
    </group>
  ),
  swing: () => (
    <group>
      <Box s={[0.08, 1.6, 0.08]} p={[-0.7, 0.8, 0]} c={C.red} />
      <Box s={[0.08, 1.6, 0.08]} p={[0.7, 0.8, 0]} c={C.red} />
      <Box s={[1.5, 0.08, 0.08]} p={[0, 1.6, 0]} c={C.red} />
      <Box s={[0.02, 1, 0.02]} p={[-0.2, 1.1, 0]} c={C.ink} />
      <Box s={[0.02, 1, 0.02]} p={[0.2, 1.1, 0]} c={C.ink} />
      <Box s={[0.5, 0.06, 0.25]} p={[0, 0.6, 0]} c={C.wood} />
    </group>
  ),
  bench: () => (
    <group>
      <Box s={[1.4, 0.08, 0.45]} p={[0, 0.45, 0]} c={C.wood} />
      <Box s={[1.4, 0.35, 0.06]} p={[0, 0.7, -0.2]} c={C.wood} />
      <Box s={[0.08, 0.45, 0.4]} p={[-0.6, 0.22, 0]} c="#57534E" />
      <Box s={[0.08, 0.45, 0.4]} p={[0.6, 0.22, 0]} c="#57534E" />
    </group>
  ),
  ball: () => (
    <group>
      <Sph rad={0.35} p={[0, 0.35, 0]} c={C.red} />
      <mesh position={[0, 0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.351, 0.03, 8, 32]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
    </group>
  ),
  dog: () => (
    <group>
      <Box s={[0.9, 0.4, 0.4]} p={[0, 0.55, 0]} c="#D97706" />
      {[-0.32, 0.32].flatMap((x) => [-0.13, 0.13].map((z) => <Box key={`${x}${z}`} s={[0.1, 0.35, 0.1]} p={[x, 0.18, z]} c="#B45309" />))}
      <Box s={[0.4, 0.38, 0.38]} p={[0.55, 0.85, 0]} c="#D97706" />
      <Box s={[0.18, 0.15, 0.2]} p={[0.8, 0.8, 0]} c="#FDE68A" />
      <Sph rad={0.04} p={[0.9, 0.84, 0]} c={C.ink} />
      <Box s={[0.08, 0.2, 0.12]} p={[0.48, 1.08, -0.15]} c="#92400E" />
      <Box s={[0.08, 0.2, 0.12]} p={[0.48, 1.08, 0.15]} c="#92400E" />
      <Box s={[0.3, 0.06, 0.06]} p={[-0.55, 0.75, 0]} r={[0, 0, 0.7]} c="#D97706" />
    </group>
  ),
  cat: () => (
    <group>
      <Sph rad={0.35} p={[0, 0.35, 0]} s={[1.3, 0.9, 0.9]} c={C.grey} />
      <Sph rad={0.25} p={[0.45, 0.7, 0]} c={C.grey} />
      <Cone rad={0.08} h={0.18} p={[0.4, 0.98, -0.12]} c={C.grey} />
      <Cone rad={0.08} h={0.18} p={[0.4, 0.98, 0.12]} c={C.grey} />
      <Box s={[0.06, 0.06, 0.55]} p={[-0.5, 0.55, 0]} r={[0.9, 0, 0]} c={C.grey} />
    </group>
  ),
  kite: () => (
    <group position={[0, 1.6, 0]}>
      <mesh rotation={[0, 0, Math.PI / 4]} castShadow>
        <boxGeometry args={[0.7, 0.7, 0.04]} />
        <meshStandardMaterial color={C.pink} />
      </mesh>
      <Box s={[0.02, 1.4, 0.02]} p={[0, -1, 0]} c={C.ink} />
      {[0, 1, 2].map((i) => (
        <Box key={i} s={[0.12, 0.08, 0.02]} p={[0, -0.6 - i * 0.3, 0]} c={BRIGHT_SAFE[i]!} />
      ))}
    </group>
  ),
  flower: () => (
    <group>
      <Cyl rt={0.03} h={0.6} p={[0, 0.3, 0]} c={C.greenDeep} />
      {Array.from({ length: 6 }, (_, i) => (
        <Sph key={i} rad={0.09} p={[Math.cos((i / 6) * Math.PI * 2) * 0.13, 0.65, Math.sin((i / 6) * Math.PI * 2) * 0.13]} c={C.pink} />
      ))}
      <Sph rad={0.08} p={[0, 0.66, 0]} c={C.yellow} />
    </group>
  ),
  house: () => <House />,
  school: () => (
    <group>
      <Box s={[2.4, 1.2, 1.2]} p={[0, 0.6, 0]} c="#FDE68A" />
      <Box s={[2.6, 0.15, 1.4]} p={[0, 1.27, 0]} c={C.orangeDeep} />
      <Box s={[0.4, 0.7, 0.05]} p={[0, 0.35, 0.61]} c={C.wood} />
      {[-0.8, -0.4, 0.4, 0.8].map((x) => (
        <Box key={x} s={[0.25, 0.3, 0.05]} p={[x, 0.75, 0.61]} c={C.sky} />
      ))}
      <Box s={[0.04, 0.9, 0.04]} p={[0, 1.8, 0]} c={C.grey} />
      <Box s={[0.4, 0.25, 0.02]} p={[0.2, 2.1, 0]} c={C.orange} />
    </group>
  ),
  temple: () => (
    <group>
      <Box s={[1.4, 0.2, 1.4]} p={[0, 0.1, 0]} c="#E7E5E4" />
      <Box s={[1, 0.9, 1]} p={[0, 0.65, 0]} c="#FEF3C7" />
      <Cone rad={0.7} h={1.3} seg={4} p={[0, 1.75, 0]} r={[0, Math.PI / 4, 0]} c={C.orange} />
      <Sph rad={0.08} p={[0, 2.45, 0]} c={C.yellow} />
      <Box s={[0.3, 0.5, 0.05]} p={[0, 0.45, 0.51]} c={C.wood} />
    </group>
  ),
  well: () => (
    <group>
      <Cyl rt={0.55} h={0.6} p={[0, 0.3, 0]} c="#A8A29E" seg={16} />
      <Cyl rt={0.45} h={0.02} p={[0, 0.61, 0]} c={C.sky} seg={16} />
      <Box s={[0.08, 1, 0.08]} p={[-0.5, 1.05, 0]} c={C.wood} />
      <Box s={[0.08, 1, 0.08]} p={[0.5, 1.05, 0]} c={C.wood} />
      <Cone rad={0.85} h={0.4} seg={4} p={[0, 1.75, 0]} r={[0, Math.PI / 4, 0]} c={C.red} />
      <Cyl rt={0.1} h={0.15} p={[0, 0.95, 0]} c={C.grey} />
    </group>
  ),
  shop: () => (
    <group>
      <Box s={[1.6, 1, 1]} p={[0, 0.5, 0]} c={C.cream} />
      {[0, 1, 2, 3].map((i) => (
        <Box key={i} s={[0.4, 0.06, 0.5]} p={[-0.6 + i * 0.4, 1.1, 0.7]} r={[0.35, 0, 0]} c={i % 2 ? "#FFFFFF" : C.green} />
      ))}
      <Box s={[1.4, 0.35, 0.3]} p={[0, 0.2, 0.65]} c={C.wood} />
      {[-0.4, 0, 0.4].map((x, i) => (
        <Sph key={x} rad={0.1} p={[x, 0.45, 0.65]} c={[C.red, C.yellow, C.orange][i]!} />
      ))}
    </group>
  ),
  hospital: () => (
    <group>
      <Box s={[1.8, 1.6, 1.2]} p={[0, 0.8, 0]} c="#FFFFFF" />
      <Box s={[0.5, 0.15, 0.05]} p={[0, 1.25, 0.61]} c={C.red} />
      <Box s={[0.15, 0.5, 0.05]} p={[0, 1.25, 0.61]} c={C.red} />
      <Box s={[0.5, 0.6, 0.05]} p={[0, 0.3, 0.61]} c={C.sky} />
    </group>
  ),
  pond: () => (
    <group>
      <Cyl rt={1.1} h={0.06} p={[0, 0.03, 0]} c="#38BDF8" seg={28} />
      <Sph rad={0.1} p={[0.4, 0.08, 0.3]} c={C.green} s={[1.5, 0.3, 1.5]} />
      <Sph rad={0.1} p={[-0.5, 0.08, -0.2]} c={C.green} s={[1.5, 0.3, 1.5]} />
    </group>
  ),
  compass: () => (
    <group>
      <Cyl rt={0.7} h={0.08} p={[0, 0.04, 0]} c="#FFFFFF" seg={32} />
      <Cone rad={0.12} h={0.7} p={[0, 0.12, -0.35]} r={[-Math.PI / 2, 0, 0]} c={C.red} />
      <Cone rad={0.12} h={0.7} p={[0, 0.12, 0.35]} r={[Math.PI / 2, 0, 0]} c={C.grey} />
    </group>
  ),
  stove: () => (
    <group>
      <Box s={[1.2, 0.2, 0.7]} p={[0, 0.7, 0]} c="#57534E" />
      <Box s={[1.3, 0.6, 0.8]} p={[0, 0.3, 0]} c={C.cream} />
      <Cyl rt={0.18} h={0.04} p={[-0.3, 0.82, 0]} c={C.ink} />
      <Cyl rt={0.18} h={0.04} p={[0.3, 0.82, 0]} c={C.ink} />
      <Cone rad={0.1} h={0.2} p={[-0.3, 0.92, 0]} c={C.sky} />
    </group>
  ),
  pot: () => (
    <group>
      <Cyl rt={0.4} rb={0.3} h={0.5} p={[0, 0.25, 0]} c="#C2410C" seg={20} />
      <Cyl rt={0.42} h={0.06} p={[0, 0.52, 0]} c="#9A3412" seg={20} />
    </group>
  ),
  broom: () => (
    <group rotation={[0, 0, 0.25]}>
      <Cyl rt={0.03} h={1.4} p={[0, 0.9, 0]} c={C.wood} />
      <Cone rad={0.25} h={0.5} p={[0, 0.2, 0]} c="#FDE68A" r={[Math.PI, 0, 0]} />
    </group>
  ),
  bucket: () => (
    <group>
      <Cyl rt={0.35} rb={0.27} h={0.55} p={[0, 0.27, 0]} c={C.blue} />
      <mesh position={[0, 0.6, 0]}>
        <torusGeometry args={[0.3, 0.02, 6, 20, Math.PI]} />
        <meshStandardMaterial color={C.grey} />
      </mesh>
    </group>
  ),
  wateringCan: () => (
    <group>
      <Cyl rt={0.28} h={0.45} p={[0, 0.25, 0]} c={C.green} />
      <Cyl rt={0.04} rb={0.06} h={0.6} p={[0.42, 0.42, 0]} r={[0, 0, -0.9]} c={C.green} />
      <Cyl rt={0.1} h={0.05} p={[0.66, 0.6, 0]} r={[0, 0, -0.9]} c={C.greenDeep} />
    </group>
  ),
  plant: () => (
    <group>
      <Box s={[1.2, 0.2, 0.6]} p={[0, 0.1, 0]} c="#92400E" />
      {[-0.4, 0, 0.4].map((x) => (
        <group key={x} position={[x, 0.2, 0]}>
          <Cyl rt={0.02} h={0.35} p={[0, 0.17, 0]} c={C.greenDeep} />
          <Sph rad={0.14} p={[0, 0.4, 0]} c={C.green} s={[1, 0.6, 1]} />
          <Sph rad={0.07} p={[0.08, 0.32, 0.05]} c={C.red} />
        </group>
      ))}
    </group>
  ),
  tap: () => (
    <group>
      <Box s={[0.1, 1, 0.1]} p={[0, 0.5, 0]} c={C.grey} />
      <Box s={[0.4, 0.08, 0.08]} p={[0.15, 1, 0]} c={C.grey} />
      <Cyl rt={0.05} h={0.15} p={[0.33, 0.92, 0]} c={C.grey} />
      <Cyl rt={0.02} h={0.3} p={[0.33, 0.7, 0]} c={C.sky} />
      <Cyl rt={0.3} h={0.1} p={[0.33, 0.05, 0]} c="#E7E5E4" />
    </group>
  ),
  plates: () => (
    <group>
      {[0, 1, 2, 3].map((i) => (
        <Cyl key={i} rt={0.35} rb={0.25} h={0.06} p={[0, 0.04 + i * 0.07, 0]} c={i % 2 ? "#FFFFFF" : "#E0F2FE"} seg={24} />
      ))}
    </group>
  ),
  farmer: () => (
    <group>
      <Person shirt={C.green} hat="#FDE68A" />
      <Box s={[0.04, 1.5, 0.04]} p={[0.4, 0.75, 0]} c={C.wood} />
      <Box s={[0.3, 0.06, 0.12]} p={[0.4, 0.05, 0.05]} c={C.grey} />
    </group>
  ),
  doctor: () => (
    <group>
      <Person shirt="#FFFFFF" />
      <Box s={[0.18, 0.06, 0.02]} p={[0.1, 1, 0.27]} c={C.red} />
      <Box s={[0.06, 0.18, 0.02]} p={[0.1, 1, 0.27]} c={C.red} />
      <mesh position={[0, 1.05, 0.2]} rotation={[0.3, 0, 0]}>
        <torusGeometry args={[0.15, 0.015, 6, 20, Math.PI]} />
        <meshStandardMaterial color={C.ink} />
      </mesh>
    </group>
  ),
  teacher: () => (
    <group>
      <Person shirt={C.purple} p={[-0.4, 0, 0]} />
      <Box s={[1, 0.7, 0.05]} p={[0.45, 1.1, -0.2]} c="#166534" />
      <Box s={[0.04, 0.9, 0.04]} p={[0.45, 0.45, -0.2]} c={C.wood} />
    </group>
  ),
  potter: () => (
    <group>
      <Person shirt={C.orange} p={[-0.4, 0, 0]} />
      <Cyl rt={0.35} h={0.08} p={[0.35, 0.45, 0]} c="#57534E" />
      <Cyl rt={0.2} h={0.4} p={[0.35, 0.3, 0]} c="#57534E" />
      <Cyl rt={0.12} rb={0.22} h={0.3} p={[0.35, 0.64, 0]} c="#C2410C" />
    </group>
  ),
  carpenter: () => (
    <group>
      <Person shirt={C.blue} p={[-0.4, 0, 0]} />
      <Box s={[0.9, 0.08, 0.4]} p={[0.4, 0.6, 0]} c={C.wood} />
      <Box s={[0.08, 0.6, 0.35]} p={[0.05, 0.3, 0]} c="#78350F" />
      <Box s={[0.08, 0.6, 0.35]} p={[0.75, 0.3, 0]} c="#78350F" />
      <Box s={[0.35, 0.12, 0.02]} p={[0.4, 0.75, 0.1]} c={C.grey} />
    </group>
  ),
  tailor: () => (
    <group>
      <Person shirt={C.pink} p={[-0.4, 0, 0]} />
      <Box s={[0.8, 0.6, 0.5]} p={[0.4, 0.3, 0]} c={C.wood} />
      <Box s={[0.45, 0.3, 0.15]} p={[0.4, 0.75, 0]} c={C.ink} />
      <Box s={[0.4, 0.02, 0.4]} p={[0.4, 0.61, 0.05]} c={C.sky} />
    </group>
  ),
  cobbler: () => (
    <group>
      <Person shirt={C.amber} p={[-0.4, 0, 0]} />
      <Box s={[0.4, 0.15, 0.2]} p={[0.35, 0.08, 0]} c="#78350F" />
      <Box s={[0.15, 0.2, 0.2]} p={[0.2, 0.2, 0]} c="#78350F" />
    </group>
  ),
  firstAid: () => (
    <group>
      <Box s={[0.9, 0.6, 0.4]} p={[0, 0.3, 0]} c="#FFFFFF" />
      <Box s={[0.4, 0.12, 0.02]} p={[0, 0.3, 0.21]} c={C.red} />
      <Box s={[0.12, 0.4, 0.02]} p={[0, 0.3, 0.21]} c={C.red} />
      <Box s={[0.3, 0.06, 0.1]} p={[0, 0.63, 0]} c={C.grey} />
    </group>
  ),
  extinguisher: () => (
    <group>
      <Cyl rt={0.2} h={0.9} p={[0, 0.45, 0]} c={C.red} />
      <Sph rad={0.2} p={[0, 0.9, 0]} c={C.red} />
      <Box s={[0.08, 0.15, 0.08]} p={[0, 1.13, 0]} c={C.ink} />
      <Cyl rt={0.03} h={0.5} p={[0.2, 0.9, 0]} r={[0, 0, -0.6]} c={C.ink} />
    </group>
  ),
  wetSign: () => (
    <group>
      <Box s={[0.6, 1, 0.04]} p={[0, 0.5, 0.15]} r={[-0.25, 0, 0]} c={C.yellow} />
      <Box s={[0.6, 1, 0.04]} p={[0, 0.5, -0.15]} r={[0.25, 0, 0]} c={C.yellow} />
      <Cone rad={0.15} h={0.25} seg={3} p={[0, 0.6, 0.29]} r={[Math.PI / 2 - 0.25, 0, 0]} c={C.ink} />
    </group>
  ),
  socket: () => (
    <group>
      <Box s={[0.9, 1.2, 0.08]} p={[0, 0.9, 0]} c="#E7E5E4" />
      <Box s={[0.5, 0.5, 0.06]} p={[0, 0.9, 0.05]} c="#FFFFFF" />
      {[-0.1, 0.1].map((x) => (
        <Cyl key={x} rt={0.035} h={0.05} p={[x, 0.95, 0.09]} r={[Math.PI / 2, 0, 0]} c={C.ink} />
      ))}
      <Cyl rt={0.035} h={0.05} p={[0, 0.8, 0.09]} r={[Math.PI / 2, 0, 0]} c={C.ink} />
      <Cone rad={0.12} h={0.25} seg={3} p={[0, 1.35, 0.06]} c={C.yellow} />
    </group>
  ),
  phone: () => (
    <group>
      <Box s={[0.5, 0.9, 0.08]} p={[0, 0.6, 0]} r={[-0.2, 0, 0]} c={C.ink} />
      <Box s={[0.42, 0.72, 0.02]} p={[0, 0.62, 0.05]} r={[-0.2, 0, 0]} c={C.sky} />
      <Box s={[0.5, 0.1, 0.5]} p={[0, 0.05, 0]} c={C.grey} />
    </group>
  ),
  trafficLight: () => (
    <group>
      <Cyl rt={0.05} h={1.4} p={[0, 0.7, 0]} c="#44403C" />
      <Box s={[0.35, 0.9, 0.3]} p={[0, 1.7, 0]} c={C.ink} />
      <Sph rad={0.1} p={[0, 1.98, 0.15]} c={C.red} />
      <Sph rad={0.1} p={[0, 1.7, 0.15]} c={C.amber} />
      <Sph rad={0.1} p={[0, 1.42, 0.15]} c={C.green} />
    </group>
  ),
  family: () => (
    <group>
      <Person shirt={C.blue} p={[-0.5, 0, 0]} />
      <Person shirt={C.pink} p={[0.5, 0, 0]} />
      <group scale={0.65}>
        <Person shirt={C.yellow} p={[0, 0, 0.4]} />
      </group>
    </group>
  ),
  cow: () => (
    <group>
      <Box s={[1.2, 0.6, 0.6]} p={[0, 0.8, 0]} c="#FFFFFF" />
      <Box s={[0.4, 0.3, 0.02]} p={[0.1, 0.9, 0.31]} c={C.ink} />
      {[-0.45, 0.45].flatMap((x) => [-0.2, 0.2].map((z) => <Box key={`${x}${z}`} s={[0.14, 0.5, 0.14]} p={[x, 0.25, z]} c="#FFFFFF" />))}
      <Box s={[0.4, 0.4, 0.4]} p={[0.75, 1, 0]} c="#FFFFFF" />
      <Box s={[0.2, 0.2, 0.32]} p={[0.98, 0.92, 0]} c="#FBCFE8" />
      <Cone rad={0.05} h={0.2} p={[0.7, 1.28, -0.15]} c={C.cream} />
      <Cone rad={0.05} h={0.2} p={[0.7, 1.28, 0.15]} c={C.cream} />
      <Sph rad={0.12} p={[-0.1, 0.45, 0]} c="#FBCFE8" />
    </group>
  ),
  hen: () => (
    <group>
      <Sph rad={0.35} p={[0, 0.45, 0]} s={[1.2, 1, 1]} c="#FFFFFF" />
      <Sph rad={0.2} p={[0.32, 0.8, 0]} c="#FFFFFF" />
      <Cone rad={0.06} h={0.15} p={[0.53, 0.78, 0]} r={[0, 0, -Math.PI / 2]} c={C.amber} />
      <Box s={[0.12, 0.12, 0.04]} p={[0.32, 1.02, 0]} c={C.red} />
      <Cyl rt={0.02} h={0.2} p={[-0.05, 0.1, 0.1]} c={C.amber} />
      <Cyl rt={0.02} h={0.2} p={[-0.05, 0.1, -0.1]} c={C.amber} />
      <Sph rad={0.1} p={[0.5, 0.06, 0.3]} c="#FEF3C7" s={[1, 1.3, 1]} />
    </group>
  ),
  beehive: () => (
    <group>
      {[0, 1, 2, 3].map((i) => (
        <Cyl key={i} rt={0.42 - i * 0.08} rb={0.45 - i * 0.08} h={0.25} p={[0, 0.12 + i * 0.23, 0]} c={i % 2 ? "#FCD34D" : C.amber} />
      ))}
      <Sph rad={0.08} p={[0.5, 0.8, 0.2]} c={C.yellow} s={[1.3, 1, 1]} />
      <Sph rad={0.08} p={[-0.4, 1.1, 0.1]} c={C.yellow} s={[1.3, 1, 1]} />
    </group>
  ),
  sheep: () => (
    <group>
      {[-0.3, 0, 0.3].map((x) => (
        <Sph key={x} rad={0.32} p={[x, 0.7, 0]} c="#F5F5F4" />
      ))}
      <Sph rad={0.36} p={[0, 0.85, 0]} c="#F5F5F4" />
      <Box s={[0.28, 0.32, 0.26]} p={[0.62, 0.85, 0]} c="#44403C" />
      {[-0.3, 0.3].flatMap((x) => [-0.15, 0.15].map((z) => <Box key={`${x}${z}`} s={[0.1, 0.45, 0.1]} p={[x, 0.22, z]} c="#44403C" />))}
    </group>
  ),
  fish: () => (
    <group position={[0, 0.4, 0]}>
      <Sph rad={0.3} s={[1.5, 1, 0.6]} c={C.orange} />
      <Cone rad={0.22} h={0.35} p={[-0.55, 0, 0]} r={[0, 0, Math.PI / 2]} c={C.orangeDeep} />
      <Sph rad={0.05} p={[0.3, 0.08, 0.15]} c={C.ink} />
    </group>
  ),
  boat: () => (
    <group>
      <Box s={[1.6, 0.3, 0.6]} p={[0, 0.2, 0]} c={C.wood} />
      <Box s={[0.05, 1.2, 0.05]} p={[0, 0.9, 0]} c="#78350F" />
      <mesh position={[0.3, 1, 0]} castShadow>
        <coneGeometry args={[0.5, 1, 3]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
    </group>
  ),
  monitor: () => (
    <group>
      <Box s={[1.5, 0.95, 0.08]} p={[0, 1, 0]} c={C.ink} />
      <Box s={[1.36, 0.8, 0.02]} p={[0, 1, 0.05]} c={C.sky} />
      <Box s={[0.12, 0.45, 0.08]} p={[0, 0.3, 0]} c="#44403C" />
      <Box s={[0.6, 0.05, 0.35]} p={[0, 0.03, 0]} c="#44403C" />
    </group>
  ),
  keyboard: () => (
    <group>
      <Box s={[1.4, 0.08, 0.5]} p={[0, 0.04, 0]} c="#44403C" />
      {Array.from({ length: 3 }, (_, r) =>
        Array.from({ length: 10 }, (_, c) => <Box key={`${r}-${c}`} s={[0.1, 0.04, 0.1]} p={[-0.59 + c * 0.13, 0.1, -0.15 + r * 0.14]} c="#F5F5F4" />),
      )}
    </group>
  ),
  mouse: () => (
    <group>
      <Sph rad={0.2} p={[0, 0.1, 0]} s={[0.8, 0.5, 1.2]} c="#F5F5F4" />
      <Box s={[0.01, 0.04, 0.12]} p={[0, 0.2, -0.12]} c="#44403C" />
    </group>
  ),
  cpu: () => (
    <group>
      <Box s={[0.5, 1.2, 1]} p={[0, 0.6, 0]} c="#44403C" />
      <Cyl rt={0.05} h={0.02} p={[0, 1, 0.51]} r={[Math.PI / 2, 0, 0]} c={C.green} />
      <Box s={[0.35, 0.06, 0.02]} p={[0, 0.8, 0.51]} c={C.ink} />
    </group>
  ),
  speaker: () => (
    <group>
      <Box s={[0.4, 0.7, 0.4]} p={[0, 0.35, 0]} c={C.ink} />
      <Cyl rt={0.13} h={0.02} p={[0, 0.25, 0.21]} r={[Math.PI / 2, 0, 0]} c="#57534E" />
      <Cyl rt={0.07} h={0.02} p={[0, 0.52, 0.21]} r={[Math.PI / 2, 0, 0]} c="#57534E" />
    </group>
  ),
  printer: () => (
    <group>
      <Box s={[1.1, 0.45, 0.7]} p={[0, 0.25, 0]} c="#E7E5E4" />
      <Box s={[0.7, 0.02, 0.5]} p={[0, 0.5, -0.1]} r={[-0.3, 0, 0]} c="#FFFFFF" />
      <Box s={[0.7, 0.02, 0.3]} p={[0, 0.2, 0.45]} c="#FFFFFF" />
    </group>
  ),
  apple: () => (
    <group>
      <Sph rad={0.28} p={[0, 0.28, 0]} c={C.red} />
      <Cyl rt={0.02} h={0.12} p={[0, 0.6, 0]} c={C.brown} />
      <Sph rad={0.07} p={[0.07, 0.62, 0]} s={[1.4, 0.5, 0.8]} c={C.green} />
    </group>
  ),
  mango: () => (
    <group>
      <Sph rad={0.28} p={[0, 0.3, 0]} s={[0.85, 1.15, 0.8]} c={C.amber} />
      <Sph rad={0.07} p={[0.06, 0.64, 0]} s={[1.4, 0.5, 0.8]} c={C.green} />
    </group>
  ),
  car: () => (
    <group>
      <Box s={[1, 0.3, 0.5]} p={[0, 0.3, 0]} c={C.blue} />
      <Box s={[0.55, 0.25, 0.45]} p={[-0.05, 0.57, 0]} c={C.sky} />
      {[-0.32, 0.32].flatMap((x) => [-0.26, 0.26].map((z) => <Cyl key={`${x}${z}`} rt={0.13} h={0.08} p={[x, 0.14, z]} r={[Math.PI / 2, 0, 0]} c={C.ink} />))}
    </group>
  ),
  star: () => (
    <mesh position={[0, 0.4, 0]} castShadow>
      <octahedronGeometry args={[0.35, 0]} />
      <meshStandardMaterial color={C.yellow} flatShading />
    </mesh>
  ),
  book: () => (
    <group>
      <Box s={[0.7, 0.14, 0.5]} p={[0, 0.07, 0]} c={C.purple} />
      <Box s={[0.66, 0.1, 0.46]} p={[0.02, 0.07, 0]} c="#FFFFFF" />
    </group>
  ),
  pencil: () => (
    <group rotation={[0, 0, Math.PI / 2]} position={[0, 0.08, 0]}>
      <Cyl rt={0.07} h={1} c={C.yellow} seg={6} />
      <Cone rad={0.07} h={0.18} p={[0, 0.59, 0]} c="#FDE68A" seg={6} />
      <Cyl rt={0.07} h={0.1} p={[0, -0.55, 0]} c={C.pink} seg={6} />
    </group>
  ),
};


/** Renders a named low-poly model. */
export function Model({ name, ...props }: { name: ModelName } & GroupProps) {
  const M = MODELS[name];
  return <group {...props}>{M ? <M /> : null}</group>;
}
