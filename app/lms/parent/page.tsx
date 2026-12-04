import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { LinkChildDialog } from "@/components/parent/link-child-dialog";
import { Avatar } from "@/components/ui/avatar";
import { StreakFlame, XpBar } from "@/components/ui/gamification";
import { EmptyState } from "@/components/ui/misc";
import { requirePageUser } from "@/lib/auth/session";
import { Enrollment, Submission, User } from "@/models";

export const metadata: Metadata = { title: "Parent" };

export default async function ParentHome() {
  const user = await requirePageUser(["PARENT"]);
  const children = await User.find({ _id: { $in: user.parentOf }, role: "STUDENT" }).select("name learnerId avatarUrl xp streak").lean();
  const ids = children.map((c) => c._id);
  const [enrolments, pending] = await Promise.all([
    Enrollment.aggregate<{ _id: unknown; n: number; avg: number }>([
      { $match: { user: { $in: ids }, status: "ACTIVE" } },
      { $group: { _id: "$user", n: { $sum: 1 }, avg: { $avg: "$progressPercent" } } },
    ]),
    Submission.aggregate<{ _id: unknown; n: number }>([
      { $match: { user: { $in: ids }, status: "SUBMITTED" } },
      { $group: { _id: "$user", n: { $sum: 1 } } },
    ]),
  ]);
  const stats = new Map(enrolments.map((e) => [String(e._id), e]));
  const awaiting = new Map(pending.map((p) => [String(p._id), p.n]));

  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(" ")[0]}`} description="Follow your child's learning journey." actions={<LinkChildDialog />} />
      {children.length === 0 ? (
        <EmptyState icon={<Users />} title="No linked children" description="Use your child's invite code to link their account." action={<LinkChildDialog />} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {children.map((child) => {
            const st = stats.get(String(child._id));
            return (
              <Link
                key={String(child._id)}
                href={`/lms/parent/children/${String(child._id)}`}
                className="surface-pop group block p-4 sm:p-5"
              >
                <div className="flex items-center gap-3 sm:gap-4">
                  <Avatar name={child.name} src={child.avatarUrl} size="lg" />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-semibold">{child.name}</h2>
                    <p className="whitespace-nowrap font-mono text-xs text-muted sm:text-sm">{child.learnerId}</p>
                  </div>
                  <StreakFlame days={child.streak?.current ?? 0} className="shrink-0" />
                </div>
                <XpBar xp={child.xp ?? 0} className="mt-5" />
                <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-[13px] text-muted">
                  <span>
                    {st?.n ?? 0} course{st?.n === 1 ? "" : "s"} · avg progress {Math.round(st?.avg ?? 0)}%
                    {awaiting.get(String(child._id)) ? ` · ${awaiting.get(String(child._id))} awaiting grading` : ""}
                  </span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
