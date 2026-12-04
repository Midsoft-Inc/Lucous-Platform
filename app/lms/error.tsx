"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Error boundary for every LMS page: keeps the failure contained with a retry. */
export default function LmsError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[lucous:lms]", error);
  }, [error]);
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-4 text-center">
      <h1 className="font-serif text-4xl tracking-tight">This page hit a snag</h1>
      <p className="mt-3 text-muted">Something went wrong while loading. Your progress is safe — please try again.</p>
      {error.digest && <p className="mt-2 font-mono text-xs text-muted">Ref: {error.digest}</p>}
      <div className="mt-8 flex gap-3">
        <Button onClick={reset}>
          <RotateCcw /> Try again
        </Button>
        <Button asChild variant="secondary">
          <Link href="/lms">Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
