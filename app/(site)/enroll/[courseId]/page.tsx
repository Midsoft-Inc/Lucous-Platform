import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Clock, ShieldCheck } from "lucide-react";
import { CourseThumbnail } from "@/components/courses/course-thumbnail";
import { Price } from "@/components/courses/price";
import { EnrollStepper } from "@/components/enroll/enroll-stepper";
import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Container } from "@/components/ui/misc";
import { getCurrentUser } from "@/lib/auth/session";
import { getPublishedCourseCard } from "@/lib/queries/courses";
import { toPaise } from "@/lib/razorpay";
import { formatDuration } from "@/lib/utils";
import { effectivePrice } from "@/models";

export const metadata: Metadata = { title: "Enroll", robots: { index: false } };

type Params = Promise<{ courseId: string }>;

export default async function EnrollPage({ params }: { params: Params }) {
  const { courseId } = await params;
  const course = await getPublishedCourseCard(courseId);
  if (!course) notFound();

  // Prefill for signed-in students buying another course.
  const user = await getCurrentUser();
  const initial = user?.role === "STUDENT" ? { name: user.name, email: user.email ?? "", phone: user.phone } : undefined;

  return (
    <section className="relative isolate -mt-16 overflow-hidden pt-16">
      <GlowBlobs variant="subtle" />
      <Container className="grid gap-8 py-10 lg:grid-cols-[1fr_360px] lg:gap-10 lg:py-14">
        <div className="order-2 animate-pop-in rounded-2xl border border-border bg-surface p-6 shadow-pop sm:p-8 lg:order-1">
          <EnrollStepper
            courseId={course.id}
            courseTitle={course.title}
            amountPaise={toPaise(effectivePrice(course))}
            initial={initial}
          />
        </div>

        <aside className="order-1 lg:order-2 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-2xl border border-border bg-surface p-3 shadow-card">
            <CourseThumbnail title={course.title} category={course.category} src={course.thumbnailUrl} priority />
            <div className="p-3 pt-4">
              <p className="t-eyebrow">You&rsquo;re enrolling in</p>
              <h1 className="mt-1.5 text-lg font-semibold leading-snug">{course.title}</h1>
              <ul className="mt-2 flex gap-4 text-[13px] text-muted">
                <li className="inline-flex items-center gap-1.5"><BookOpen className="size-4" aria-hidden /> {course.lessonCount} lessons</li>
                <li className="inline-flex items-center gap-1.5"><Clock className="size-4" aria-hidden /> {formatDuration(course.durationMinutes)}</li>
              </ul>
              <Price price={course.price} discountPrice={course.discountPrice} className="mt-4 border-t border-border pt-4" />
              <p className="mt-4 flex items-start gap-2 rounded-lg bg-success-soft/60 p-3 text-xs leading-relaxed text-muted">
                <ShieldCheck className="size-4 shrink-0 text-success" aria-hidden />
                Your account is created automatically after payment and login details are emailed to you.
              </p>
              <Link href={`/courses/${course.slug}`} className="mt-3 inline-block text-[13px] font-medium text-primary underline-offset-4 hover:underline">
                View course details
              </Link>
            </div>
          </div>
        </aside>
      </Container>
    </section>
  );
}
