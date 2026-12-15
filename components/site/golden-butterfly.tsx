"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

/**
 * A golden butterfly drifting slowly inside its parent box. Uses the real
 * butterfly artwork; the wings fold and open by turning the image in 3D around
 * the body line, in short slow bursts with long glides, while the butterfly
 * wanders on a smooth path and turns gradually when it changes direction.
 * Everything runs on refs, so React never re-renders while it flies.
 */
type Zone = { x: number; y: number; w: number; h: number };

// Butterfly image is 339 × 462; the body runs from the tail (bottom-left) to the head (right).
const ASPECT = 339 / 462;
const HINGE = { x: 66, y: 80 }; // % of the image: a point on the body
const AXIS = "0.79, -0.61, 0"; // body direction, the axis the wings fold around

export function GoldenButterfly({
  zone,
  size = "clamp(70px, 16cqw, 160px)",
  speed = 1,
  flapRate = 1,
  seed = 0,
  sparkleEvery = 120,
}: {
  zone: Zone;
  /** Height of the butterfly (cqw units are % of the photo width). */
  size?: string;
  /** Path speed multiplier (lower is slower). */
  speed?: number;
  /** Wing-beat speed multiplier. */
  flapRate?: number;
  /** Start point on the path, so several butterflies don't move in step. */
  seed?: number;
  /** Milliseconds between sparkles (0 turns the trail off). */
  sparkleEvery?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const fly = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const wings = useRef<HTMLDivElement>(null);
  const trail = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = performance.now();
    let t = seed * 41.7 + 3;
    let beat = seed * 1.3;
    let facing = 1; // 1 = heading right, -1 = heading left (smoothed)
    let lastSpark = 0;
    let prevX = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = Boolean(e?.isIntersecting)));
    io.observe(el);

    const spark = (x: number, y: number) => {
      const host = trail.current;
      if (!host) return;
      const s = document.createElement("span");
      const d = 1.5 + Math.random() * 2;
      s.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${d}px;height:${d}px;border-radius:999px;background:radial-gradient(circle,#FFF8DC 0%,#FFD54A 50%,rgba(255,190,60,0) 75%);box-shadow:0 0 ${d * 2.5}px rgba(255,200,70,0.9);pointer-events:none`;
      host.appendChild(s);
      const a = s.animate(
        [
          { transform: "translate(-50%,-50%) scale(1)", opacity: 0.85 },
          { transform: `translate(calc(-50% + ${(Math.random() - 0.5) * 20}px), calc(-50% + ${20 + Math.random() * 30}px)) scale(0.3)`, opacity: 0 },
        ],
        { duration: 1800 + Math.random() * 1200, easing: "ease-out" },
      );
      a.onfinish = () => s.remove();
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      const W = el.clientWidth;
      const H = el.clientHeight;
      t += dt * 0.22 * speed * (reduce ? 0.2 : 1);

      // Smooth, unhurried wandering inside the zone.
      const nx = 0.5 + 0.36 * Math.sin(t * 0.8) + 0.12 * Math.sin(t * 1.9 + 1.1);
      const ny = 0.5 + 0.3 * Math.sin(t * 1.1 + 0.7) + 0.14 * Math.sin(t * 2.3 + 2.4);

      // Wing rhythm: a few slow beats, then a long glide with wings nearly still.
      const cycle = (t * 1.6 + seed) % 6;
      const flapping = !reduce && cycle < 2.6;
      beat += dt * (flapping ? 2.1 : 0.5) * flapRate * Math.PI * 2;
      const fold = flapping ? 34 + 32 * Math.sin(beat) : 12 + 8 * Math.sin(beat); // degrees around the body axis
      const lift = flapping ? Math.sin(beat - 0.9) * 3 : Math.sin(beat) * 1.2;

      const x = ((zone.x + zone.w * nx) / 100) * W;
      const y = ((zone.y + zone.h * ny) / 100) * H - lift;

      // Turn gradually towards the direction of travel.
      const vx = x - prevX;
      prevX = x;
      if (Math.abs(vx) > 0.02) facing += (Math.sign(vx) - facing) * Math.min(1, dt * 1.4);
      const turn = (1 - facing) * 90; // 0° heading right, 180° heading left
      const tilt = Math.sin(t * 1.3 + seed) * 6;

      if (fly.current) fly.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (face.current) face.current.style.transform = `rotateY(${turn}deg) rotateZ(${tilt}deg)`;
      if (wings.current) wings.current.style.transform = `rotate3d(${AXIS}, ${fold}deg)`;

      if (!reduce && sparkleEvery > 0 && flapping && now - lastSpark > sparkleEvery) {
        lastSpark = now;
        spark(x + (Math.random() - 0.5) * 14, y + 10);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [zone.x, zone.y, zone.w, zone.h, speed, flapRate, seed, sparkleEvery]);

  return (
    <div ref={box} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden [container-type:size]">
      <div ref={trail} className="absolute inset-0" />
      <div ref={fly} className="absolute left-0 top-0 will-change-transform" style={{ width: 0, height: 0 }}>
        <div
          className="absolute rounded-full"
          style={{
            width: `calc(${size} * 1.9)`,
            height: `calc(${size} * 1.9)`,
            left: `calc(${size} * -0.95)`,
            top: `calc(${size} * -0.95)`,
            background: "radial-gradient(circle, rgba(255,226,130,0.42) 0%, rgba(255,200,80,0.16) 35%, rgba(255,180,60,0) 68%)",
            mixBlendMode: "screen",
          }}
        />
        <div
          className="absolute"
          style={{ height: size, width: `calc(${size} * ${ASPECT})`, left: `calc(${size} * ${-ASPECT / 2})`, top: `calc(${size} * -0.5)`, perspective: "520px" }}
        >
          <div ref={face} className="relative size-full" style={{ transformStyle: "preserve-3d" }}>
            <div ref={wings} className="relative size-full" style={{ transformOrigin: `${HINGE.x}% ${HINGE.y}%`, transformStyle: "preserve-3d" }}>
              <Image src="/images/hero/butterfly.webp" alt="" fill sizes="160px" className="object-contain drop-shadow-[0_0_10px_rgba(255,196,64,0.55)]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
