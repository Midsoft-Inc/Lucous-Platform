"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, ClipboardList, Hourglass } from "lucide-react";
import type { AssignmentView } from "@/lib/queries/student";
import { EmptyState } from "@/components/ui/misc";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AssignmentCard } from "./assignment-card";

const TABS = [
  { value: "pending", label: "Pending", icon: Hourglass, empty: "Nothing pending — you're all caught up!" },
  { value: "submitted", label: "Submitted", icon: ClipboardList, empty: "Nothing waiting for grading." },
  { value: "graded", label: "Graded", icon: CheckCircle2, empty: "No graded work yet." },
] as const;

export function AssignmentsBoard({ initial }: { initial: AssignmentView[] }) {
  const [items, setItems] = useState(initial);
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("pending");

  const grouped = useMemo(() => {
    const byStatus = { pending: [] as AssignmentView[], submitted: [] as AssignmentView[], graded: [] as AssignmentView[] };
    for (const a of items) byStatus[a.status].push(a);
    // Graded: most recently graded first.
    byStatus.graded.sort((x, y) => (y.latest?.gradedAt ?? "").localeCompare(x.latest?.gradedAt ?? ""));
    return byStatus;
  }, [items]);

  const update = (next: AssignmentView) => setItems((list) => list.map((a) => (a.id === next.id ? next : a)));

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
      <TabsList>
        {TABS.map((t) => (
          <TabsTrigger key={t.value} value={t.value}>
            <t.icon /> {t.label}
            <span className="rounded-full bg-text/5 px-1.5 text-xs tabular-nums">{grouped[t.value].length}</span>
          </TabsTrigger>
        ))}
      </TabsList>
      {TABS.map((t) => (
        <TabsContent key={t.value} value={t.value}>
          {grouped[t.value].length === 0 ? (
            <EmptyState icon={<t.icon />} title={t.empty} />
          ) : (
            <div className="flex flex-col gap-4">
              {grouped[t.value].map((a) => (
                <AssignmentCard key={a.id} assignment={a} onChange={update} />
              ))}
            </div>
          )}
        </TabsContent>
      ))}
    </Tabs>
  );
}
