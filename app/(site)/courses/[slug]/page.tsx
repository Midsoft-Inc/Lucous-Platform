import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Check, ChevronDown, ChevronRight, Clock, Globe, Lock, ShieldCheck, SignalHigh } from "lucide-react";
import { LEVEL_LABEL } from "@/components/courses/course-card";
import { CourseThumbnail } from "@/components/courses/course-thumbnail";
import { Price } from "@/components/courses/price";
import { RichText } from "@/components/courses/rich-text";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Container } from "@/components/ui/misc";
import { LESSON_META, LESSON_TYPE_LIST } from "@/lib/lesson-meta";
import { getPublicCourseDetail } from "@/lib/queries/public";
import { formatDuration } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const course = await getPublicCourseDetail(slug);
  if (!course) return { title: "Course not found" };
  return {
    title: course.title,
    description: course.shortDescription,
    openGraph: { title: course.title, description: course.shortDescription, images: course.thumbnailUrl ? [course.thumbnailUrl] : [] },
  };
}

const PLURAL: Record<string, string> = {
  video: "Videos",
  game: "Games",
  simulation: "Simulations",
  quiz: "Quizzes",
  exam: "Tests",
  assignment: "Assignments",
};

export default async function CourseDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const course = await getPublicCourseDetail(slug);
  if (!course) notFound();

  const enrollHref = `/enroll/${course.id}`;
  const allLessons = course.modules.flatMap((m) => m.lessons);
  const included = LESSON_TYPE_LIST.map((t) => ({ type: t, count: allLessons.filter((l) => l.type === t).length })).filter((x) => x.count > 0);

  return (
    <>
      {/* ── Header band ─────────────────────────────────────────────── */}
      <section className="relative isolate -mt-16 overflow-hidden border-b border-border pt-16">
        <GlowBlobs variant="subtle" />
        <Container className="animate-fade-up py-10 sm:py-12">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-muted">
            <Link href="/courses" className="hover:text-primary">
              Courses
            </Link>
            <ChevronRight className="size-3.5" aria-hidden />
            <span>{course.category}</span>
          </nav>
          <div className="mt-4 max-w-3xl">
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="primary">{course.category}</Badge>
              <Badge variant="success">{LEVEL_LABEL[course.level]}</Badge>
            </div>
            <h1 className="t-h1 mt-3">{course.title}</h1>
            <p className="t-lead mt-3 max-w-2xl">{course.shortDescription}</p>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-medium text-muted">
              <li className="inline-flex items-center gap-1.5">
                <SignalHigh className="size-4 text-primary" aria-hidden /> {LEVEL_LABEL[course.level]}
              </li>
              <li className="inline-flex items-center gap-1.5">
                <BookOpen className="size-4 text-primary" aria-hidden /> {course.lessonCount} lessons
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Clock className="size-4 text-primary" aria-hidden /> {formatDuration(course.durationMinutes)}
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Globe className="size-4 text-primary" aria-hidden /> {course.language}
              </li>
            </ul>
          </div>
        </Container>
      </section>

      <Container className="grid gap-8 py-10 lg:grid-cols-[1fr_360px] lg:gap-10 lg:py-12">
        {/* ── Main column ─────────────────────────────────────────── */}
        <div className="flex min-w-0 flex-col gap-6">
          {included.length > 0 && (
            <section aria-labelledby="included" className="surface-card p-5 sm:p-6">
              <h2 id="included" className="t-h3">
                What&rsquo;s included
              </h2>
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {included.map(({ type, count }) => {
                  const Icon = LESSON_META[type].icon;
                  return (
                    <li key={type} className="flex items-center gap-3 rounded-xl border border-border bg-surface-2/60 p-3">
                      <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span>
                        <span className="block text-base font-bold leading-none tabular-nums">{count}</span>
                        <span className="text-xs text-muted">{count === 1 ? LESSON_META[type].label : PLURAL[type]}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {course.whatYoullLearn.length > 0 && (
            <section aria-labelledby="learn" className="surface-card p-5 sm:p-6">
              <h2 id="learn" className="t-h3">
                What you&rsquo;ll learn
              </h2>
              <ul className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {course.whatYoullLearn.map((item) => (
                  <li key={item} className="flex gap-2.5 text-sm leading-relaxed">
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                      <Check className="size-3" aria-hidden />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {course.description && (
            <section aria-labelledby="about" className="surface-card p-5 sm:p-6">
              <h2 id="about" className="t-h3">
                About this course
              </h2>
              <RichText text={course.description} className="mt-3" />
            </section>
          )}

          <section aria-labelledby="curriculum" className="surface-card p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="curriculum" className="t-h3">
                Curriculum
              </h2>
              <p className="text-[13px] text-muted">
                {course.modules.length} chapter{course.modules.length === 1 ? "" : "s"} · {course.lessonCount} lessons · {formatDuration(course.durationMinutes)}
              </p>
            </div>
            <ol className="mt-4 flex flex-col gap-2.5">
              {course.modules.map((m, mi) => (
                <li key={m.id}>
                  <details className="group overflow-hidden rounded-xl border border-border bg-surface transition-shadow open:shadow-soft" open={mi === 0}>
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-2/60 [&::-webkit-details-marker]:hidden">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-xs font-bold text-primary tabular-nums">{mi + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{m.title}</span>
                        {m.description && <span className="mt-0.5 block truncate text-xs text-muted">{m.description}</span>}
                      </span>
                      <span className="shrink-0 text-xs text-muted">{m.lessons.length} lessons</span>
                      <ChevronDown className="size-4 shrink-0 text-muted transition-transform duration-300 group-open:rotate-180" aria-hidden />
                    </summary>
                    <ul className="border-t border-border bg-surface-2/30 px-4 py-1.5">
                      {m.lessons.map((l) => {
                        const Icon = LESSON_META[l.type].icon;
                        return (
                          <li key={l.id} className="flex items-center gap-3 py-2.5 text-sm">
                            <Icon className="size-4 shrink-0 text-primary" aria-hidden />
                            <span className="min-w-0 flex-1 truncate">{l.title}</span>
                            {l.isPreview ? <Badge variant="success">Preview</Badge> : <Lock className="size-3.5 shrink-0 text-muted/60" aria-label="Unlocks after enrolment" />}
                            {l.durationMinutes > 0 && <span className="w-12 shrink-0 text-right text-xs tabular-nums text-muted">{l.durationMinutes} min</span>}
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                </li>
              ))}
            </ol>
          </section>

          {course.requirements.length > 0 && (
            <section aria-labelledby="req" className="surface-card p-5 sm:p-6">
              <h2 id="req" className="t-h3">
                Before you start
              </h2>
              <ul className="mt-3 flex flex-col gap-2">
                {course.requirements.map((r) => (
                  <li key={r} className="flex gap-3 text-sm text-muted">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                    {r}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="teacher" className="surface-card p-5 sm:p-6">
            <h2 id="teacher" className="t-h3">
              Your teacher
            </h2>
            <div className="mt-4 flex items-start gap-4">
              <Avatar name={course.teacher.name} src={course.teacher.avatarUrl} size="lg" />
              <div>
                <p className="font-semibold">{course.teacher.name}</p>
                {course.teacher.bio && <p className="mt-1 text-sm leading-relaxed text-muted">{course.teacher.bio}</p>}
              </div>
            </div>
          </section>
        </div>

        {/* ── Pricing card ────────────────────────────────────────── */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="animate-pop-in rounded-2xl border border-border bg-surface p-3 shadow-pop">
            <CourseThumbnail title={course.title} category={course.category} src={course.thumbnailUrl} priority />
            <div className="p-3 pt-4">
              <Price price={course.price} discountPrice={course.discountPrice} size="lg" />
              <Button asChild size="lg" block className="mt-5">
                <Link href={enrollHref}>
                  Enroll now <ArrowRight />
                </Link>
              </Button>
              <ul className="mt-5 flex flex-col gap-2.5 text-[13px] text-muted">
                {["Instant access after payment", "Videos, games, quizzes and worksheets", "Parent dashboard included"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <Check className="size-4 shrink-0 text-success" aria-hidden /> {t}
                  </li>
                ))}
                <li className="flex items-center gap-2">
                  <ShieldCheck className="size-4 shrink-0 text-success" aria-hidden /> Secure payment with Razorpay
                </li>
              </ul>
              <p className="mt-4 border-t border-border pt-4 text-xs text-muted">
                All purchases are final and non-refundable. Read our{" "}
                <Link href="/refund-policy" className="font-medium text-primary hover:underline">
                  cancellation and refund policy
                </Link>
                .
              </p>
            </div>
          </div>
        </aside>
      </Container>

      {/* Phone/tablet: price and Enroll always in reach (sticks above the footer). */}
      <div
        className="sticky bottom-0 z-30 border-t border-border bg-surface/95 px-4 pt-3 shadow-[0_-8px_24px_rgb(28_25_23/0.08)] backdrop-blur lg:hidden"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <Price price={course.price} discountPrice={course.discountPrice} />
          <Button asChild className="shrink-0">
            <Link href={enrollHref}>
              Enroll now <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </>
  );
}
