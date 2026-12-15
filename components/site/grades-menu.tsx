import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/misc";

export type GradeGroup = { grade: number; courses: { title: string; slug: string }[] };

/** "Class 5 – Maths" → "Maths" (the grade is already the column heading). */
const subject = (title: string) => title.replace(/^Class\s+\d+\s*[–-]\s*/i, "");

/** Courses mega-menu: Grade 1 to Grade 10, each with its courses. */
export function GradesMenu({ grades, onNavigate }: { grades: GradeGroup[]; onNavigate?: () => void }) {
  return (
    <Container className="py-6">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">Choose your grade</p>
        <Link href="/courses" onClick={onNavigate} className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          All courses <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      <div className="grid grid-cols-5 gap-3">
        {grades.map((g) => (
          <div key={g.grade} className="rounded-2xl border border-border bg-surface-2/50 p-3 transition-colors hover:border-primary/30 hover:bg-primary-soft/40">
            <Link href={`/courses?grade=${g.grade}`} onClick={onNavigate} className="flex items-center gap-2 text-sm font-bold text-text hover:text-primary">
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-fg">{g.grade}</span>
              Grade {g.grade}
            </Link>
            <ul className="mt-2 flex flex-col gap-1">
              {g.courses.length ? (
                g.courses.map((c) => (
                  <li key={c.slug}>
                    <Link
                      href={`/courses/${c.slug}`}
                      onClick={onNavigate}
                      className="block truncate rounded-md px-1.5 py-1 text-[13px] text-muted hover:bg-surface hover:text-primary"
                    >
                      {subject(c.title)}
                    </Link>
                  </li>
                ))
              ) : (
                <li className="px-1.5 py-1 text-[13px] text-muted/70">Coming soon</li>
              )}
            </ul>
          </div>
        ))}
      </div>
    </Container>
  );
}
