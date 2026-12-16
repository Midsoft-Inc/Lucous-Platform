"use client";

import { Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/client/toast";

/** Copies a shareable verification link for a certificate. */
export function CopyLinkButton({ path }: { path: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={async () => {
        const url = `${window.location.origin}${path}`;
        try {
          await navigator.clipboard.writeText(url);
          toast.success("Verification link copied", { description: url });
        } catch {
          toast.info(url);
        }
      }}
    >
      <Link2 /> Share link
    </Button>
  );
}
