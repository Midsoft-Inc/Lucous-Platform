import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Globe,
  ShieldCheck,
  SignalHigh,
} from "lucide-react";
import { LEVEL_LABEL } from "@/components/courses/course-card";
import { CourseThumbnail } from "@/components/courses/course-thumbnail";
import { Price } from "@/components/courses/price";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Container } from "@/components/ui/misc";
import { Reveal } from "@/components/ui/motion";
import { LESSON_META } from "@/lib/lesson-meta";
import { getCourseDetail } from "@/lib/queries/courses";
import { formatDuration } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourseDetail(slug);
  if (!course) return { title: "Course not found" };
  return {
    title: course.title,
    description: course.shortDescription,
    openGraph: { title: course.title, description: course.shortDescription, images: course.thumbnailUrl ? [course.thumbnailUrl] : [] },
  };
}


export default async function CourseDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const course = await getCourseDetail(slug);
  if (!course) notFound();

  const enrollHref = `/enroll/${course.id}`;

  return (
    <>
      <section className="relative isolate -mt-[72px] overflow-hidden pt-[72px]">
        <GlowBlobs variant="subtle" />
        <Container className="grid gap-12 py-14 lg:grid-cols-[1fr_380px] lg:py-20">
          {/* ── Main column ─────────────────────────────────────────── */}
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="text-sm text-muted">
              <Link href="/courses" className="hover:text-text">Courses</Link>
              <span className="mx-2" aria-hidden>/</span>
              <span>{course.category}</span>
            </nav>
            <Reveal>
              <h1 className="mt-4 font-serif text-5xl leading-[1] tracking-tight sm:text-6xl">{course.title}</h1>
              <p className="mt-5 max-w-2xl text-lg text-muted">{course.shortDescription}</p>
            </Reveal>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              <li className="inline-flex items-center gap-2"><SignalHigh className="size-4" aria-hidden /> {LEVEL_LABEL[course.level]}</li>
              <li className="inline-flex items-center gap-2"><BookOpen className="size-4" aria-hidden /> {course.lessonCount} lessons</li>
              <li className="inline-flex items-center gap-2"><Clock className="size-4" aria-hidden /> {formatDuration(course.durationMinutes)}</li>
              <li className="inline-flex items-center gap-2"><Globe className="size-4" aria-hidden /> {course.language}</li>
            </ul>

            {course.whatYoullLearn.length > 0 && (
              <section aria-labelledby="learn" className="mt-12 rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8">
                <h2 id="learn" className="text-3xl">What you&rsquo;ll learn</h2>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {course.whatYoullLearn.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-relaxed">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {course.description && (
              <section aria-labelledby="about" className="mt-12">
                <h2 id="about" className="text-3xl">About this course</h2>
                <div className="mt-4 flex max-w-2xl flex-col gap-4 leading-relaxed text-muted">
                  {course.description.split(/\n{2,}/).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </section>
            )}

            <section aria-labelledby="curriculum" className="mt-12">
              <h2 id="curriculum" className="text-3xl">Curriculum</h2>
              <p className="mt-2 text-sm text-muted">
                {course.modules.length} level{course.modules.length === 1 ? "" : "s"} · {course.lessonCount} lessons
              </p>
              <ol className="mt-6 flex flex-col gap-3">
                {course.modules.map((m, mi) => (
                  <li key={m.id}>
                    <details className="group rounded-2xl border border-border bg-surface shadow-soft" open={mi === 0}>
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 [&::-webkit-details-marker]:hidden">
                        <span>
                          <span className="block font-medium">{m.title}</span>
                          {m.description && <span className="mt-1 block text-sm text-muted">{m.description}</span>}
                        </span>
                        <span className="shrink-0 text-xs text-muted">{m.lessons.length} lessons</span>
                      </summary>
                      <ul className="border-t border-border px-5 py-2">
                        {m.lessons.map((l) => {
                          const Icon = LESSON_META[l.type].icon;
                          return (
                            <li key={l.id} className="flex items-center gap-3 py-3 text-sm">
                              <Icon className="size-4 shrink-0 text-muted" aria-hidden />
                              <span className="flex-1">{l.title}</span>
                              {l.isPreview && <Badge variant="primary">Preview</Badge>}
                              {l.durationMinutes > 0 && <span className="tabular-nums text-muted">{l.durationMinutes} min</span>}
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
              <section aria-labelledby="req" className="mt-12">
                <h2 id="req" className="text-3xl">Before you start</h2>
                <ul className="mt-4 list-disc space-y-2 pl-5 text-muted">
                  {course.requirements.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="teacher" className="mt-12 rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8">
              <h2 id="teacher" className="text-3xl">Your teacher</h2>
              <div className="mt-5 flex items-start gap-4">
                <Avatar name={course.teacher.name} src={course.teacher.avatarUrl} size="lg" />
                <div>
                  <p className="font-medium">{course.teacher.name}</p>
                  {course.teacher.bio && <p className="mt-2 text-sm leading-relaxed text-muted">{course.teacher.bio}</p>}
                </div>
              </div>
            </section>
          </div>

          {/* ── Pricing card ────────────────────────────────────────── */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-border bg-surface p-4 shadow-lift">
              <CourseThumbnail title={course.title} category={course.category} src={course.thumbnailUrl} priority />
              <div className="p-3 pt-5">
                <Price price={course.price} discountPrice={course.discountPrice} size="lg" />
                <Button asChild size="lg" block className="mt-6">
                  <Link href={enrollHref}>
                    Enroll now <ArrowRight />
                  </Link>
                </Button>
                <ul className="mt-6 flex flex-col gap-3 text-sm text-muted">
                  <li className="flex items-center gap-2"><Check className="size-4 text-success" aria-hidden /> Instant access after payment</li>
                  <li className="flex items-center gap-2"><Check className="size-4 text-success" aria-hidden /> Games, assignments & progress tracking</li>
                  <li className="flex items-center gap-2"><Check className="size-4 text-success" aria-hidden /> Parent dashboard included</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-success" aria-hidden /> Secure payment via Razorpay</li>
                </ul>
                <p className="mt-5 text-xs text-muted">
                  See our <Link href="/refund-policy" className="underline underline-offset-2">refund policy</Link>.
                </p>
              </div>
            </div>
          </aside>
        </Container>
      </section>
    </>
  );
}
