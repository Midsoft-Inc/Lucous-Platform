"use client";

import type { Performance } from "@/services/performance";
import { PerformanceView } from "./performance-view";

/** Read-only performance view for teachers and admins (no revise links). */
export function StudentPerformanceViewer({ data }: { data: Performance }) {
  return <PerformanceView data={data} showGamification />;
}
