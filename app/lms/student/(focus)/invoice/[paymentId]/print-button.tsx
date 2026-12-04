"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Opens the browser print dialog; choose "Save as PDF" to download the invoice. */
export function PrintButton() {
  return (
    <Button onClick={() => window.print()}>
      <Download /> Download / Print
    </Button>
  );
}
