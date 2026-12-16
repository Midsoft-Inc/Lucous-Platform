"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Fired by lib/client/api.ts after a successful save. */
export const MUTATED_EVENT = "lucous:mutated";

/**
 * A slim brand-coloured bar across the top of the page while a navigation is
 * loading, so every click gets instant feedback. Also refreshes the current
 * view after saves, so cached screens never show stale data.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Navigation finished: complete the bar, then hide it.
  useEffect(() => {
    setState((s) => (s === "loading" ? "done" : s));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 350);
  }, [pathname, search]);

  // Start on clicks of same-site links that change the page.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname.startsWith("/api/")) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      setState("loading");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // After a save, refresh the current screen's server data (debounced).
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | null = null;
    const onMutated = () => {
      if (t) clearTimeout(t);
      t = setTimeout(() => router.refresh(), 400);
    };
    window.addEventListener(MUTATED_EVENT, onMutated);
    return () => {
      window.removeEventListener(MUTATED_EVENT, onMutated);
      if (t) clearTimeout(t);
    };
  }, [router]);

  if (state === "idle") return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]">
      <div
        className="h-full origin-left bg-gradient-to-r from-[#027F6D] via-[#22C55E] to-[#F59E0B] shadow-[0_0_10px_rgba(34,197,94,0.7)]"
        style={state === "loading" ? { animation: "nav-progress 8s cubic-bezier(0.1,0.7,0.2,1) forwards" } : { transform: "scaleX(1)", opacity: 0, transition: "transform 200ms ease-out, opacity 300ms ease 150ms" }}
      />
    </div>
  );
}
