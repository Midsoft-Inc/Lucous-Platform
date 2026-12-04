"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlowBlobs } from "@/components/ui/glow-blobs";

export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[lucous:ui]", error);
  }, [error]);

  return (
    <main id="main" className="relative isolate flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <GlowBlobs variant="subtle" />
      <h1 className="font-serif text-5xl tracking-tight">Something went wrong</h1>
      <p className="mt-4 max-w-md text-muted">
        An unexpected error occurred. Please try again — if it keeps happening, contact support.
      </p>
      {error.digest && <p className="mt-2 font-mono text-xs text-muted">Ref: {error.digest}</p>}
      <Button className="mt-8" onClick={reset}>
        <RotateCcw /> Try again
      </Button>
    </main>
  );
}
