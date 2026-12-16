import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Check, ChevronRight, Clock, Globe, Layers, ShieldCheck, SignalHigh, UserRound } from "lucide-react";
import { LEVEL_LABEL } from "@/components/courses/course-card";
import { CourseThumbnail } from "@/components/courses/course-thumbnail";
import { Price } from "@/components/courses/price";
import { RichText } from "@/components/courses/rich-text";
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
      {/* ── One grid: details scroll on the left, the course card sticks on the right ── */}
      <section className="relative isolate -mt-16 overflow-x-clip pt-16">
        <GlowBlobs variant="subtle" />
        <Container className="grid animate-fade-up items-start gap-8 py-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12">
          <div className="order-2 flex min-w-0 flex-col gap-6 lg:order-1">
          <div className="min-w-0 lg:pt-4">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-muted">
              <Link href="/courses" className="hover:text-primary">
                Gamified Courses
              </Link>
              <ChevronRight className="size-3.5" aria-hidden />
              <span>{course.category}</span>
            </nav>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <Badge variant="primary">{course.category}</Badge>
              <Badge variant="success">{LEVEL_LABEL[course.level]}</Badge>
            </div>
            <h1 className="t-h1 mt-3">{course.title}</h1>
            <p className="t-lead mt-3 max-w-2xl">{course.shortDescription}</p>
            <ul className="mt-6 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { icon: UserRound, label: "Teacher", value: course.teacher.name },
                { icon: BookOpen, label: "Lessons", value: `${course.lessonCount}` },
                { icon: Clock, label: "Duration", value: formatDuration(course.durationMinutes) },
                { icon: SignalHigh, label: "Level", value: LEVEL_LABEL[course.level] },
                { icon: Globe, label: "Language", value: course.language },
                { icon: Layers, label: "Chapters", value: `${course.modules.length}` },
              ].map(({ icon: Icon, label, value }) => (
                <li key={label} className="flex items-center gap-2.5 rounded-xl border border-border bg-surface/80 px-3 py-2.5 backdrop-blur">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] text-muted">{label}</span>
                    <span className="block truncate text-sm font-semibold">{value}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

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

          </div>

          <aside className="order-1 lg:sticky lg:top-24 lg:order-2 lg:self-start" aria-label="Price and enrolment">
            <div className="animate-pop-in rounded-2xl border border-border bg-surface p-3 shadow-pop">
              <CourseThumbnail title={course.title} category={course.category} src={course.thumbnailUrl} priority />
              <div className="p-3 pt-4">
                <Price price={course.price} discountPrice={course.discountPrice} size="lg" />
                <Button asChild size="lg" block className="mt-4">
                  <Link href={enrollHref}>
                    Enroll now <ArrowRight />
                  </Link>
                </Button>
                <ul className="mt-4 grid gap-2 text-[13px] text-muted">
                  {["Instant access after payment", "Class Play Zone, games & labs included", "Certificate when you pass the final test"].map((t) => (
                    <li key={t} className="flex items-center gap-2">
                      <Check className="size-4 shrink-0 text-success" aria-hidden /> {t}
                    </li>
                  ))}
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="size-4 shrink-0 text-success" aria-hidden /> Secure payment with Razorpay
                  </li>
                </ul>
                <p className="mt-4 border-t border-border pt-3 text-xs text-muted">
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
      </section>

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
