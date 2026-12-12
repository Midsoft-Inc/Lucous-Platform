"use client";

import type { ReactElement } from "react";
import type { OrgName } from "@/lib/activities3d/types";
import { Box, Cone, Cyl, Model, Sph } from "./models";
import { C, Tree, type GroupProps } from "./three-kit";

/**
 * Low-poly living things (animals, plants and microbes) built from primitives.
 * Each sits on y = 0 and is roughly one unit across, so engines can place them freely.
 */

const legs = (pairs: [number, number][], c: string, h = 0.32, r = 0.05) =>
  pairs.map(([x, z], i) => <Cyl key={i} rt={r} h={h} p={[x, h / 2, z]} c={c} seg={8} />);

const eyes = (x: number, y: number, z: number, gap = 0.08, rad = 0.035) => (
  <>
    <Sph rad={rad} p={[x - gap, y, z]} c={C.ink} />
    <Sph rad={rad} p={[x + gap, y, z]} c={C.ink} />
  </>
);

/** Thin stick between two points in the xz/y plane (for insect legs, antennae, whiskers). */
function Stick({ a, b, c, r = 0.02 }: { a: [number, number, number]; b: [number, number, number]; c: string; r?: number }) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  // Rotate the default +Y cylinder onto the a→b direction.
  const yaw = Math.atan2(dx, dz);
  const pitch = Math.acos(Math.max(-1, Math.min(1, dy / (len || 1))));
  return (
    <group position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} rotation={[0, yaw, 0]}>
      <mesh rotation={[pitch, 0, 0]}>
        <cylinderGeometry args={[r, r, len, 6]} />
        <meshStandardMaterial color={c} />
      </mesh>
    </group>
  );
}

const insectLegs = (c: string, y = 0.12, spread = 0.32) =>
  [-0.18, 0, 0.18].flatMap((x, i) => [
    <Stick key={`l${i}`} a={[x, y, 0.06]} b={[x * 1.3, 0.0, spread]} c={c} />,
    <Stick key={`r${i}`} a={[x, y, -0.06]} b={[x * 1.3, 0.0, -spread]} c={c} />,
  ]);

const ORGS: Record<OrgName, { label: string; make: () => ReactElement }> = {
  // ── Invertebrates ──────────────────────────────────────────────────
  ant: {
    label: "Ant",
    make: () => (
      <group scale={1.3}>
        <Sph rad={0.1} p={[-0.22, 0.14, 0]} c="#292524" />
        <Sph rad={0.08} p={[0, 0.14, 0]} c="#292524" s={[1.2, 1, 1]} />
        <Sph rad={0.14} p={[0.26, 0.16, 0]} c="#292524" s={[1.3, 1, 1]} />
        {insectLegs("#292524")}
        <Stick a={[-0.28, 0.2, 0.03]} b={[-0.45, 0.36, 0.12]} c="#292524" r={0.012} />
        <Stick a={[-0.28, 0.2, -0.03]} b={[-0.45, 0.36, -0.12]} c="#292524" r={0.012} />
      </group>
    ),
  },
  butterfly: {
    label: "Butterfly",
    make: () => (
      <group position={[0, 0.5, 0]}>
        <Cyl rt={0.04} h={0.5} p={[0, 0, 0]} r={[0, 0, Math.PI / 2]} c="#292524" />
        {[1, -1].map((s) => (
          <group key={s} rotation={[s * 0.35, 0, 0]}>
            <Sph rad={0.28} p={[0.08, 0.02, s * 0.3]} s={[1, 0.08, 1.1]} c={C.orange} />
            <Sph rad={0.18} p={[-0.18, 0.02, s * 0.22]} s={[1, 0.08, 1]} c="#FDE047" />
            <Sph rad={0.06} p={[0.12, 0.05, s * 0.4]} s={[1, 0.5, 1]} c="#292524" />
          </group>
        ))}
        <Stick a={[0.24, 0.02, 0.02]} b={[0.42, 0.18, 0.1]} c="#292524" r={0.012} />
        <Stick a={[0.24, 0.02, -0.02]} b={[0.42, 0.18, -0.1]} c="#292524" r={0.012} />
      </group>
    ),
  },
  bee: {
    label: "Honey bee",
    make: () => (
      <group position={[0, 0.45, 0]} scale={1.2}>
        <Sph rad={0.2} s={[1.35, 1, 1]} c="#FACC15" />
        {[-0.1, 0.06].map((x) => (
          <Cyl key={x} rt={0.205} h={0.06} p={[x, 0, 0]} r={[0, 0, Math.PI / 2]} c="#292524" />
        ))}
        <Sph rad={0.1} p={[0.3, 0.03, 0]} c="#292524" />
        <Sph rad={0.16} p={[0, 0.2, 0.12]} s={[1, 0.1, 0.6]} c="#E0F2FE" />
        <Sph rad={0.16} p={[0, 0.2, -0.12]} s={[1, 0.1, 0.6]} c="#E0F2FE" />
        <Cone rad={0.03} h={0.1} p={[-0.3, 0, 0]} r={[0, 0, Math.PI / 2]} c="#292524" />
      </group>
    ),
  },
  spider: {
    label: "Spider",
    make: () => (
      <group scale={1.2}>
        <Sph rad={0.18} p={[-0.12, 0.2, 0]} c="#44403C" />
        <Sph rad={0.11} p={[0.14, 0.18, 0]} c="#57534E" />
        {[-0.06, 0.04, 0.12, 0.2].flatMap((x, i) => [
          <Stick key={`a${i}`} a={[x, 0.2, 0.06]} b={[x + (i - 1.5) * 0.12, 0.28, 0.3]} c="#292524" r={0.015} />,
          <Stick key={`b${i}`} a={[x + (i - 1.5) * 0.12, 0.28, 0.3]} b={[x + (i - 1.5) * 0.18, 0, 0.42]} c="#292524" r={0.015} />,
          <Stick key={`c${i}`} a={[x, 0.2, -0.06]} b={[x + (i - 1.5) * 0.12, 0.28, -0.3]} c="#292524" r={0.015} />,
          <Stick key={`d${i}`} a={[x + (i - 1.5) * 0.12, 0.28, -0.3]} b={[x + (i - 1.5) * 0.18, 0, -0.42]} c="#292524" r={0.015} />,
        ])}
      </group>
    ),
  },
  earthworm: {
    label: "Earthworm",
    make: () => (
      <group>
        {Array.from({ length: 9 }, (_, i) => (
          <Sph key={i} rad={0.075 - Math.abs(i - 3) * 0.004} p={[(i - 4) * 0.1, 0.07, Math.sin(i * 0.9) * 0.12]} c={i === 2 ? "#BE7C78" : "#E4A3A0"} />
        ))}
      </group>
    ),
  },
  snail: {
    label: "Snail",
    make: () => (
      <group>
        <Cyl rt={0.08} rb={0.1} h={0.55} p={[0, 0.08, 0]} r={[0, 0, Math.PI / 2]} c="#D6B99A" />
        <mesh position={[-0.05, 0.3, 0]} rotation={[0, 0, 0]} castShadow>
          <torusGeometry args={[0.16, 0.1, 12, 24]} />
          <meshStandardMaterial color="#92400E" />
        </mesh>
        <Sph rad={0.1} p={[-0.05, 0.3, 0]} c="#B45309" />
        <Stick a={[0.24, 0.12, 0.04]} b={[0.32, 0.34, 0.07]} c="#D6B99A" r={0.015} />
        <Stick a={[0.24, 0.12, -0.04]} b={[0.32, 0.34, -0.07]} c="#D6B99A" r={0.015} />
        <Sph rad={0.025} p={[0.32, 0.35, 0.07]} c={C.ink} />
        <Sph rad={0.025} p={[0.32, 0.35, -0.07]} c={C.ink} />
      </group>
    ),
  },
  crab: {
    label: "Crab",
    make: () => (
      <group>
        <Sph rad={0.25} p={[0, 0.2, 0]} s={[1, 0.5, 1.3]} c="#DC2626" />
        {eyes(0.2, 0.34, 0, 0.08, 0.035)}
        {[0.22, -0.22].map((z) => (
          <Sph key={z} rad={0.09} p={[0.32, 0.2, z * 1.6]} s={[1.3, 0.8, 1]} c="#EF4444" />
        ))}
        {[-0.1, 0, 0.1].flatMap((x, i) => [
          <Stick key={`l${i}`} a={[x, 0.15, 0.25]} b={[x - 0.05, 0, 0.45]} c="#B91C1C" r={0.02} />,
          <Stick key={`r${i}`} a={[x, 0.15, -0.25]} b={[x - 0.05, 0, -0.45]} c="#B91C1C" r={0.02} />,
        ])}
      </group>
    ),
  },
  // ── Vertebrates ────────────────────────────────────────────────────
  fish: { label: "Fish", make: () => <Model name="fish" position={[0, 0.3, 0]} /> },
  frog: {
    label: "Frog",
    make: () => (
      <group>
        <Sph rad={0.25} p={[0, 0.2, 0]} s={[1.2, 0.75, 1]} c="#22C55E" />
        <Sph rad={0.08} p={[0.16, 0.38, 0.11]} c="#4ADE80" />
        <Sph rad={0.08} p={[0.16, 0.38, -0.11]} c="#4ADE80" />
        <Sph rad={0.04} p={[0.22, 0.41, 0.12]} c={C.ink} />
        <Sph rad={0.04} p={[0.22, 0.41, -0.12]} c={C.ink} />
        <Sph rad={0.11} p={[-0.18, 0.08, 0.22]} s={[1.6, 0.5, 0.8]} c="#16A34A" />
        <Sph rad={0.11} p={[-0.18, 0.08, -0.22]} s={[1.6, 0.5, 0.8]} c="#16A34A" />
      </group>
    ),
  },
  snake: {
    label: "Snake",
    make: () => (
      <group>
        {Array.from({ length: 11 }, (_, i) => (
          <Sph key={i} rad={0.08 - i * 0.004} p={[0.4 - i * 0.08, 0.08, Math.sin(i * 0.8) * 0.18]} c={i % 3 === 0 ? "#65A30D" : "#84CC16"} />
        ))}
        <Sph rad={0.1} p={[0.48, 0.1, 0]} s={[1.3, 0.8, 1]} c="#4D7C0F" />
        {eyes(0.54, 0.16, 0, 0.05, 0.022)}
      </group>
    ),
  },
  lizard: {
    label: "Lizard",
    make: () => (
      <group>
        <Sph rad={0.12} p={[0, 0.12, 0]} s={[2, 0.6, 1]} c="#A3A35A" />
        <Sph rad={0.08} p={[0.3, 0.13, 0]} s={[1.4, 0.7, 1]} c="#8F8F4A" />
        <Cone rad={0.06} h={0.5} p={[-0.45, 0.1, 0]} r={[0, 0, Math.PI / 2]} c="#A3A35A" />
        {legs([[0.12, 0.14], [0.12, -0.14], [-0.14, 0.14], [-0.14, -0.14]], "#8F8F4A", 0.1, 0.03)}
        {eyes(0.36, 0.18, 0, 0.05, 0.02)}
      </group>
    ),
  },
  turtle: {
    label: "Turtle",
    make: () => (
      <group>
        <mesh position={[0, 0.12, 0]} scale={[1.2, 0.7, 1]} castShadow>
          <sphereGeometry args={[0.3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#4D7C0F" flatShading />
        </mesh>
        <Sph rad={0.09} p={[0.4, 0.14, 0]} c="#A3E635" />
        {legs([[0.22, 0.2], [0.22, -0.2], [-0.22, 0.2], [-0.22, -0.2]], "#A3E635", 0.14, 0.06)}
      </group>
    ),
  },
  sparrow: {
    label: "Sparrow",
    make: () => (
      <group position={[0, 0.05, 0]}>
        <Sph rad={0.18} p={[0, 0.3, 0]} s={[1.3, 1, 1]} c="#A16207" />
        <Sph rad={0.12} p={[0.2, 0.45, 0]} c="#78350F" />
        <Cone rad={0.04} h={0.1} p={[0.33, 0.44, 0]} r={[0, 0, -Math.PI / 2]} c="#FBBF24" />
        <Box s={[0.22, 0.03, 0.12]} p={[-0.26, 0.34, 0]} c="#78350F" r={[0, 0, 0.3]} />
        <Sph rad={0.12} p={[0.02, 0.28, 0]} s={[0.9, 0.7, 1.05]} c="#E7E5E4" />
        {eyes(0.26, 0.5, 0, 0.08, 0.025)}
        {legs([[0, 0.05], [0, -0.05]], "#FB923C", 0.16, 0.015)}
      </group>
    ),
  },
  parrot: {
    label: "Parrot",
    make: () => (
      <group>
        <Sph rad={0.18} p={[0, 0.42, 0]} s={[0.9, 1.4, 0.9]} c="#16A34A" />
        <Sph rad={0.12} p={[0.06, 0.72, 0]} c="#22C55E" />
        <Cone rad={0.05} h={0.12} p={[0.18, 0.7, 0]} r={[0, 0, -2.2]} c="#DC2626" />
        <Box s={[0.08, 0.5, 0.06]} p={[-0.12, 0.12, 0]} r={[0, 0, 0.35]} c="#15803D" />
        {eyes(0.12, 0.76, 0, 0.08, 0.022)}
        <Cyl rt={0.02} h={0.6} p={[0, 0.2, 0]} r={[Math.PI / 2, 0, 0]} c="#78350F" />
      </group>
    ),
  },
  eagle: {
    label: "Eagle",
    make: () => (
      <group position={[0, 0.25, 0]}>
        <Sph rad={0.2} p={[0, 0.25, 0]} s={[1.4, 0.9, 1]} c="#57351F" />
        <Sph rad={0.13} p={[0.3, 0.36, 0]} c="#F5F5F4" />
        <Cone rad={0.05} h={0.12} p={[0.45, 0.34, 0]} r={[0, 0, -Math.PI / 2]} c="#FBBF24" />
        <Box s={[0.4, 0.04, 0.9]} p={[0, 0.32, 0.55]} r={[0.25, 0, 0]} c="#3F2A1A" />
        <Box s={[0.4, 0.04, 0.9]} p={[0, 0.32, -0.55]} r={[-0.25, 0, 0]} c="#3F2A1A" />
        {eyes(0.38, 0.42, 0, 0.07, 0.022)}
      </group>
    ),
  },
  penguin: {
    label: "Penguin",
    make: () => (
      <group>
        <Sph rad={0.22} p={[0, 0.35, 0]} s={[0.9, 1.5, 0.9]} c="#1C1917" />
        <Sph rad={0.17} p={[0.07, 0.32, 0]} s={[0.7, 1.4, 0.9]} c="#FAFAF9" />
        <Sph rad={0.13} p={[0, 0.72, 0]} c="#1C1917" />
        <Cone rad={0.04} h={0.1} p={[0.14, 0.7, 0]} r={[0, 0, -Math.PI / 2]} c="#F97316" />
        <Box s={[0.12, 0.03, 0.15]} p={[0.04, 0.02, 0.08]} c="#F97316" />
        <Box s={[0.12, 0.03, 0.15]} p={[0.04, 0.02, -0.08]} c="#F97316" />
      </group>
    ),
  },
  hen: { label: "Hen", make: () => <Model name="hen" /> },
  cow: { label: "Cow", make: () => <Model name="cow" scale={0.8} /> },
  dog: { label: "Dog", make: () => <Model name="dog" /> },
  cat: { label: "Cat", make: () => <Model name="cat" /> },
  camel: {
    label: "Camel",
    make: () => (
      <group scale={0.85}>
        <Sph rad={0.32} p={[0, 0.78, 0]} s={[1.5, 0.9, 0.9]} c="#C2925B" />
        <Sph rad={0.2} p={[-0.05, 1.05, 0]} c="#B07D45" />
        <Cyl rt={0.08} rb={0.11} h={0.55} p={[0.5, 1.05, 0]} r={[0, 0, -0.5]} c="#C2925B" />
        <Sph rad={0.13} p={[0.66, 1.32, 0]} s={[1.5, 1, 1]} c="#B07D45" />
        {legs([[0.3, 0.15], [0.3, -0.15], [-0.3, 0.15], [-0.3, -0.15]], "#B07D45", 0.6, 0.06)}
        {eyes(0.74, 1.4, 0, 0.08, 0.025)}
      </group>
    ),
  },
  elephant: {
    label: "Elephant",
    make: () => (
      <group scale={0.8}>
        <Sph rad={0.42} p={[0, 0.85, 0]} s={[1.35, 1, 1]} c="#9CA3AF" />
        <Sph rad={0.27} p={[0.55, 1.0, 0]} c="#9CA3AF" />
        <Cyl rt={0.07} rb={0.05} h={0.6} p={[0.75, 0.68, 0]} r={[0, 0, 0.25]} c="#8B929C" />
        <Sph rad={0.25} p={[0.45, 1.0, 0.3]} s={[0.25, 1, 1]} c="#A8AFB8" />
        <Sph rad={0.25} p={[0.45, 1.0, -0.3]} s={[0.25, 1, 1]} c="#A8AFB8" />
        <Cone rad={0.03} h={0.22} p={[0.72, 0.85, 0.12]} r={[0, 0, -2]} c="#FAFAF9" />
        <Cone rad={0.03} h={0.22} p={[0.72, 0.85, -0.12]} r={[0, 0, -2]} c="#FAFAF9" />
        {legs([[0.32, 0.2], [0.32, -0.2], [-0.32, 0.2], [-0.32, -0.2]], "#8B929C", 0.55, 0.11)}
        {eyes(0.74, 1.08, 0, 0.12, 0.025)}
      </group>
    ),
  },
  monkey: {
    label: "Monkey",
    make: () => (
      <group>
        <Sph rad={0.2} p={[0, 0.45, 0]} s={[1, 1.2, 0.9]} c="#92400E" />
        <Sph rad={0.16} p={[0.05, 0.78, 0]} c="#92400E" />
        <Sph rad={0.1} p={[0.15, 0.75, 0]} s={[0.6, 0.9, 1]} c="#F5D0A9" />
        <Sph rad={0.06} p={[0.02, 0.84, 0.17]} c="#F5D0A9" />
        <Sph rad={0.06} p={[0.02, 0.84, -0.17]} c="#F5D0A9" />
        <mesh position={[-0.25, 0.35, 0]} rotation={[0, 0, 0.6]}>
          <torusGeometry args={[0.18, 0.03, 8, 16, Math.PI * 1.3]} />
          <meshStandardMaterial color="#78350F" />
        </mesh>
        {legs([[0.06, 0.1], [0.06, -0.1]], "#78350F", 0.3, 0.05)}
        {eyes(0.2, 0.82, 0, 0.06, 0.022)}
      </group>
    ),
  },
  deer: {
    label: "Deer",
    make: () => (
      <group scale={0.85}>
        <Sph rad={0.28} p={[0, 0.75, 0]} s={[1.5, 0.85, 0.8]} c="#C08552" />
        <Cyl rt={0.07} rb={0.09} h={0.4} p={[0.38, 1.0, 0]} r={[0, 0, -0.5]} c="#C08552" />
        <Sph rad={0.12} p={[0.5, 1.2, 0]} s={[1.5, 1, 1]} c="#A86E3D" />
        <Stick a={[0.45, 1.3, 0.05]} b={[0.4, 1.6, 0.18]} c="#78350F" r={0.02} />
        <Stick a={[0.45, 1.3, -0.05]} b={[0.4, 1.6, -0.18]} c="#78350F" r={0.02} />
        <Stick a={[0.42, 1.48, 0.13]} b={[0.55, 1.6, 0.2]} c="#78350F" r={0.015} />
        <Stick a={[0.42, 1.48, -0.13]} b={[0.55, 1.6, -0.2]} c="#78350F" r={0.015} />
        {legs([[0.25, 0.12], [0.25, -0.12], [-0.25, 0.12], [-0.25, -0.12]], "#A86E3D", 0.6, 0.04)}
        {[0.1, -0.1, 0.25].map((z, i) => (
          <Sph key={i} rad={0.035} p={[-0.05 + i * 0.12, 0.98, z * 0.6]} c="#FAFAF9" />
        ))}
      </group>
    ),
  },
  bat: {
    label: "Bat",
    make: () => (
      <group position={[0, 0.55, 0]}>
        <Sph rad={0.12} s={[1, 1.3, 1]} c="#292524" />
        <Sph rad={0.08} p={[0, 0.17, 0]} c="#292524" />
        <Cone rad={0.03} h={0.08} p={[0, 0.27, 0.04]} c="#292524" />
        <Cone rad={0.03} h={0.08} p={[0, 0.27, -0.04]} c="#292524" />
        {[1, -1].map((s) => (
          <mesh key={s} position={[0, 0.02, s * 0.32]} rotation={[s * 0.2, 0, 0]}>
            <boxGeometry args={[0.32, 0.02, 0.45]} />
            <meshStandardMaterial color="#44403C" />
          </mesh>
        ))}
      </group>
    ),
  },
  rabbit: {
    label: "Rabbit",
    make: () => (
      <group>
        <Sph rad={0.22} p={[0, 0.22, 0]} s={[1.2, 1, 1]} c="#FAFAF9" />
        <Sph rad={0.14} p={[0.24, 0.4, 0]} c="#FAFAF9" />
        <Sph rad={0.05} p={[0.15, 0.68, 0.05]} s={[0.6, 2.8, 1]} c="#F5F5F4" />
        <Sph rad={0.05} p={[0.15, 0.68, -0.05]} s={[0.6, 2.8, 1]} c="#F5F5F4" />
        <Sph rad={0.06} p={[-0.26, 0.26, 0]} c="#E7E5E4" />
        {eyes(0.34, 0.45, 0, 0.07, 0.022)}
      </group>
    ),
  },
  // ── Plants and fungi ───────────────────────────────────────────────
  tree: { label: "Mango tree", make: () => <Tree scale={0.75} /> },
  pine: {
    label: "Pine tree",
    make: () => (
      <group>
        <Cyl rt={0.08} h={0.5} p={[0, 0.25, 0]} c="#78350F" />
        {[0, 1, 2].map((i) => (
          <Cone key={i} rad={0.5 - i * 0.12} h={0.6} p={[0, 0.65 + i * 0.35, 0]} c={i === 1 ? "#166534" : "#14532D"} seg={8} />
        ))}
        {[0.15, -0.12].map((x, i) => (
          <Cone key={i} rad={0.05} h={0.12} p={[x, 0.45, 0.25 - i * 0.5]} c="#92400E" />
        ))}
      </group>
    ),
  },
  flower: { label: "Flowering plant", make: () => <Model name="flower" /> },
  grass: {
    label: "Grass",
    make: () => (
      <group>
        {Array.from({ length: 12 }, (_, i) => (
          <Cone key={i} rad={0.03} h={0.45 + (i % 3) * 0.1} p={[Math.cos(i * 2.1) * 0.15, 0.25, Math.sin(i * 2.1) * 0.15]} r={[Math.sin(i) * 0.25, 0, Math.cos(i) * 0.25]} c={i % 2 ? "#65A30D" : "#4D7C0F"} seg={4} />
        ))}
      </group>
    ),
  },
  fern: {
    label: "Fern",
    make: () => (
      <group>
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <group key={i} rotation={[0, a, 0.7]} position={[0, 0.05, 0]}>
              {Array.from({ length: 5 }, (_, j) => (
                <Sph key={j} rad={0.07 - j * 0.008} p={[0, 0.12 + j * 0.11, 0]} s={[2.4, 0.3, 0.6]} c="#15803D" />
              ))}
              <Cyl rt={0.012} h={0.6} p={[0, 0.3, 0]} c="#166534" seg={5} />
            </group>
          );
        })}
      </group>
    ),
  },
  moss: {
    label: "Moss",
    make: () => (
      <group>
        <mesh position={[0, 0.12, 0]} scale={[1.3, 0.6, 1]} castShadow>
          <dodecahedronGeometry args={[0.25]} />
          <meshStandardMaterial color="#A8A29E" flatShading />
        </mesh>
        {Array.from({ length: 14 }, (_, i) => (
          <Sph key={i} rad={0.07} p={[Math.cos(i * 1.7) * 0.22, 0.24 + (i % 3) * 0.02, Math.sin(i * 1.7) * 0.16]} c={i % 2 ? "#4D7C0F" : "#65A30D"} />
        ))}
      </group>
    ),
  },
  mushroom: {
    label: "Mushroom",
    make: () => (
      <group>
        <Cyl rt={0.07} rb={0.09} h={0.35} p={[0, 0.17, 0]} c="#FAFAF9" />
        <mesh position={[0, 0.34, 0]} castShadow>
          <sphereGeometry args={[0.26, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#DC2626" />
        </mesh>
        {[[0.1, 0.48, 0.12], [-0.12, 0.46, 0.08], [0.02, 0.56, -0.08], [-0.05, 0.42, -0.2], [0.18, 0.42, -0.08]].map((p, i) => (
          <Sph key={i} rad={0.035} p={p as [number, number, number]} c="#FFFFFF" />
        ))}
      </group>
    ),
  },
  cactus: {
    label: "Cactus",
    make: () => (
      <group>
        <Cyl rt={0.13} h={0.9} p={[0, 0.45, 0]} c="#16A34A" seg={10} />
        <Sph rad={0.13} p={[0, 0.9, 0]} c="#16A34A" />
        <Cyl rt={0.07} h={0.3} p={[0.22, 0.6, 0]} c="#15803D" />
        <Cyl rt={0.07} h={0.18} p={[0.14, 0.45, 0]} r={[0, 0, Math.PI / 2]} c="#15803D" />
        <Cyl rt={0.07} h={0.25} p={[-0.2, 0.5, 0]} c="#15803D" />
        <Cyl rt={0.07} h={0.14} p={[-0.12, 0.38, 0]} r={[0, 0, Math.PI / 2]} c="#15803D" />
        <Sph rad={0.06} p={[0, 1.02, 0]} c="#F472B6" />
      </group>
    ),
  },
  lotus: {
    label: "Lotus",
    make: () => (
      <group>
        <Cyl rt={0.42} h={0.02} p={[0, 0.02, 0]} c="#16A34A" />
        {Array.from({ length: 8 }, (_, i) => (
          <group key={i} rotation={[0, (i / 8) * Math.PI * 2, 0]}>
            <Sph rad={0.09} p={[0.11, 0.2, 0]} s={[0.6, 1.6, 0.9]} c={i % 2 ? "#F9A8D4" : "#F472B6"} />
          </group>
        ))}
        <Sph rad={0.07} p={[0, 0.2, 0]} c="#FDE047" />
      </group>
    ),
  },
  algae: {
    label: "Algae (Spirogyra)",
    make: () => (
      <group position={[0, 0.3, 0]}>
        {[0, 0.12, -0.12].map((z, k) => (
          <group key={k} position={[0, k * 0.08, z]}>
            {Array.from({ length: 10 }, (_, i) => (
              <Sph key={i} rad={0.05} p={[(i - 4.5) * 0.09, Math.sin(i * 0.9 + k) * 0.05, 0]} c={i % 2 ? "#22C55E" : "#4ADE80"} />
            ))}
          </group>
        ))}
      </group>
    ),
  },
  // ── Microbes (drawn large, as if seen through a microscope) ─────────
  bacteria: {
    label: "Bacteria",
    make: () => (
      <group position={[0, 0.35, 0]} rotation={[0, 0, 0.3]}>
        <Cyl rt={0.14} h={0.4} r={[0, 0, Math.PI / 2]} c="#A78BFA" />
        <Sph rad={0.14} p={[0.2, 0, 0]} c="#A78BFA" />
        <Sph rad={0.14} p={[-0.2, 0, 0]} c="#A78BFA" />
        <Stick a={[-0.32, 0, 0]} b={[-0.5, 0.1, 0.05]} c="#7C3AED" r={0.012} />
        <Stick a={[-0.5, 0.1, 0.05]} b={[-0.65, -0.05, 0]} c="#7C3AED" r={0.012} />
      </group>
    ),
  },
  virus: {
    label: "Virus",
    make: () => (
      <group position={[0, 0.35, 0]}>
        <Sph rad={0.22} c="#F87171" />
        {Array.from({ length: 14 }, (_, i) => {
          const phi = Math.acos(1 - (2 * (i + 0.5)) / 14);
          const th = Math.PI * (1 + Math.sqrt(5)) * i;
          const d: [number, number, number] = [Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)];
          return (
            <group key={i}>
              <Stick a={[d[0] * 0.2, d[1] * 0.2, d[2] * 0.2]} b={[d[0] * 0.32, d[1] * 0.32, d[2] * 0.32]} c="#B91C1C" r={0.015} />
              <Sph rad={0.035} p={[d[0] * 0.33, d[1] * 0.33, d[2] * 0.33]} c="#FCA5A5" />
            </group>
          );
        })}
      </group>
    ),
  },
  amoeba: {
    label: "Amoeba",
    make: () => (
      <group position={[0, 0.2, 0]}>
        {[[0, 0, 0, 0.28], [0.25, 0, 0.1, 0.15], [-0.2, 0, 0.18, 0.13], [0.05, 0, -0.27, 0.14], [-0.25, 0, -0.12, 0.12]].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x!, y!, z!]} scale={[1, 0.45, 1]}>
            <sphereGeometry args={[r!, 16, 12]} />
            <meshStandardMaterial color="#93C5FD" transparent opacity={0.75} />
          </mesh>
        ))}
        <Sph rad={0.08} p={[0, 0.05, 0]} c="#1D4ED8" />
      </group>
    ),
  },
  paramecium: {
    label: "Paramecium",
    make: () => (
      <group position={[0, 0.25, 0]} rotation={[0, 0.4, 0]}>
        <mesh scale={[1.8, 0.5, 0.8]}>
          <sphereGeometry args={[0.22, 20, 14]} />
          <meshStandardMaterial color="#99F6E4" transparent opacity={0.85} />
        </mesh>
        <Sph rad={0.06} p={[0.05, 0.05, 0]} c="#0F766E" />
        {Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return <Stick key={i} a={[Math.cos(a) * 0.38, 0, Math.sin(a) * 0.17]} b={[Math.cos(a) * 0.46, 0, Math.sin(a) * 0.22]} c="#14B8A6" r={0.008} />;
        })}
      </group>
    ),
  },
  yeast: {
    label: "Yeast",
    make: () => (
      <group position={[0, 0.2, 0]}>
        <Sph rad={0.16} s={[1, 0.85, 0.9]} c="#FDE68A" />
        <Sph rad={0.1} p={[0.2, 0.08, 0]} s={[1, 0.85, 0.9]} c="#FCD34D" />
        <Sph rad={0.13} p={[-0.18, -0.02, 0.18]} s={[1, 0.85, 0.9]} c="#FDE68A" />
        <Sph rad={0.06} p={[0.3, 0.14, 0]} c="#FBBF24" />
      </group>
    ),
  },
  mould: {
    label: "Bread mould",
    make: () => (
      <group>
        <Box s={[0.7, 0.14, 0.55]} p={[0, 0.07, 0]} c="#E9C893" />
        {Array.from({ length: 9 }, (_, i) => (
          <group key={i} position={[Math.cos(i * 2.4) * 0.22, 0.14, Math.sin(i * 2.4) * 0.16]}>
            <Cyl rt={0.008} h={0.14} p={[0, 0.07, 0]} c="#D9F99D" seg={5} />
            <Sph rad={0.035} p={[0, 0.15, 0]} c={i % 2 ? "#3F6212" : "#1C1917"} />
          </group>
        ))}
      </group>
    ),
  },
};

export const ORG_NAMES = Object.keys(ORGS) as OrgName[];
export const orgLabel = (n: OrgName) => ORGS[n].label;

export function Organism({ name, ...props }: { name: OrgName } & GroupProps) {
  return <group {...props}>{ORGS[name].make()}</group>;
}
