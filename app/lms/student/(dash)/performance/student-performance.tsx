"use client";

import type { Performance } from "@/services/performance";
import { PerformanceView } from "@/components/performance/performance-view";

export function StudentPerformance({ data }: { data: Performance }) {
  return <PerformanceView data={data} reviseHref={(courseId, lessonId) => `/lms/student/learn/${courseId}?lesson=${lessonId}`} />;
}
