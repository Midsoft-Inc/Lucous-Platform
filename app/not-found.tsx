import Link from "next/link";
import { Button } from "@/components/ui/button";
import { GlowBlobs } from "@/components/ui/glow-blobs";

export default function NotFound() {
  return (
    <main id="main" className="relative isolate flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <GlowBlobs variant="subtle" />
      <p className="text-sm uppercase tracking-[0.2em] text-muted">404</p>
      <h1 className="mt-3 font-serif text-5xl tracking-tight sm:text-6xl">This page wandered off</h1>
      <p className="mt-4 max-w-md text-muted">The page you&rsquo;re looking for doesn&rsquo;t exist or has moved.</p>
      <Button asChild className="mt-8">
        <Link href="/">Back to Lucous</Link>
      </Button>
    </main>
  );
}
