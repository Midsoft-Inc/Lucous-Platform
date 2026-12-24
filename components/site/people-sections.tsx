import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, GraduationCap, HeartHandshake, School } from "lucide-react";
import { Container, SectionHeading } from "@/components/ui/misc";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/motion";

const AUDIENCE = [
  {
    tag: "For students",
    icon: GraduationCap,
    title: "Learn by playing, not by cramming",
    body: "3D labs, games and quizzes for every chapter, from Class 1 to Class 10. Ask the teacher whenever you are stuck.",
    image: "/images/people/girl-laptop.webp",
    alt: "A smiling girl learning on her laptop",
    href: "/courses",
    cta: "Explore courses",
  },
  {
    tag: "For parents",
    icon: HeartHandshake,
    title: "See every step of your child's progress",
    body: "A parent dashboard with scores, weak topics, marked worksheets and teacher feedback, so you know when to help.",
    image: "/images/people/mother-daughter-laptop.webp",
    alt: "A mother and her daughter learning together on a laptop",
    href: "/lms/login",
    cta: "Parent sign in",
  },
  {
    tag: "For teachers and schools",
    icon: School,
    title: "Teach more, grade less",
    body: "Ready-made courses, instant quiz marking, a worksheet grading queue and a class view of who needs help.",
    image: "/images/people/tutor-laptop.webp",
    alt: "A teacher guiding a student on a laptop",
    href: "/schools",
    cta: "Lucous for schools",
  },
];

/** Who Lucous is for: three photo cards for students, parents and teachers. */
export function AudienceCards() {
  return (
    <section className="section">
      <Container>
        <SectionHeading
          eyebrow="Made for every family"
          title="One platform for students, parents and teachers"
          description="Everyone sees the same progress, so learning continues at school and at home."
          align="center"
        />
        <RevealGroup className="mt-8 grid gap-5 sm:mt-12 md:grid-cols-3">
          {AUDIENCE.map((a) => (
            <RevealItem key={a.tag} className="h-full">
              <Link
                href={a.href}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-card transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-lift"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image src={a.image} alt={a.alt} fill sizes="(min-width: 768px) 33vw, 92vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white shadow-soft">
                    <a.icon className="size-3.5" aria-hidden /> {a.tag}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <h3 className="text-lg font-semibold leading-snug">{a.title}</h3>
                  <p className="t-small mt-2 flex-1">{a.body}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                    {a.cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </div>
              </Link>
            </RevealItem>
          ))}
        </RevealGroup>
        <Reveal className="mx-auto mt-14 max-w-4xl sm:mt-20">
          <h3 className="text-center text-2xl font-bold tracking-[-0.02em] sm:text-3xl">Lucous at Glance</h3>
          <div className="relative mt-6 aspect-video overflow-hidden rounded-3xl border border-border bg-black shadow-card sm:mt-8">
            <iframe
              src="https://www.youtube-nocookie.com/embed/LeVirO6Y2gk?rel=0&modestbranding=1"
              title="Lucous at Glance"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 size-full"
            />
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

/** Photo mosaic of Indian classrooms with a short message, on the website's deep teal background. */
export function ClassroomMosaic() {
  return (
    <section className="section relative isolate overflow-hidden bg-[linear-gradient(110deg,#082A3D_0%,#0A3843_45%,#0E4A3E_100%)] text-white">
      <div aria-hidden className="absolute -right-24 -top-24 -z-10 size-96 rounded-full bg-[#F97316] opacity-20 blur-3xl" />
      <div aria-hidden className="absolute -bottom-32 -left-20 -z-10 size-96 rounded-full bg-[#22C55E] opacity-20 blur-3xl" />
      <Container className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <Reveal>
          <span className="inline-flex w-fit items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#FB923C]">
            <span className="h-px w-6 bg-[#FB923C]" aria-hidden />
            Made for Indian classrooms
          </span>
          <h2 className="mt-4 text-[1.85rem] font-bold leading-[1.15] tracking-[-0.02em] text-white sm:text-[2.6rem]">
            Every chapter of your syllabus, <span className="text-[#FACC15]">brought to life</span>
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
            Maths, Science, English and more for Class 1 to Class 10, chapter by chapter, with videos, 3D labs, games, quizzes and worksheets that follow the school syllabus.
          </p>
          <ul className="mt-7 grid gap-3 text-sm text-white/90 sm:grid-cols-2">
            {["Class 1 to Class 10", "3D labs and games in every chapter", "Worksheets checked by teachers", "Progress reports for parents"].map((t) => (
              <li key={t} className="flex items-center gap-2.5">
                <BookOpenCheck className="size-4 shrink-0 text-[#4ADE80]" aria-hidden /> {t}
              </li>
            ))}
          </ul>
          <Link
            href="/courses"
            className="group mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-[#EA580C] px-6 text-sm font-semibold text-white shadow-[0_10px_26px_-10px_rgba(234,88,12,0.9)] transition-colors hover:bg-[#C2410C] sm:text-base"
          >
            Find your class <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </Reveal>
        <Reveal delay={0.1} className="grid aspect-[6/5] grid-cols-6 grid-rows-[repeat(6,minmax(0,1fr))] gap-3 sm:gap-4">
          <div className="relative col-span-4 row-span-4 overflow-hidden rounded-3xl">
            <Image src="/images/people/girls-uniform.webp" alt="Schoolgirls in uniform smiling together" fill sizes="(min-width: 1024px) 420px, 62vw" className="object-cover" />
          </div>
          <div className="relative col-span-2 row-span-3 overflow-hidden rounded-3xl">
            <Image src="/images/people/boy-laptop.webp" alt="A boy studying on his laptop at home" fill sizes="(min-width: 1024px) 210px, 31vw" className="object-cover" />
          </div>
          <div className="relative col-span-2 row-span-3 overflow-hidden rounded-3xl">
            <Image src="/images/people/mother-son-tablet.webp" alt="A mother and son learning on a tablet" fill sizes="(min-width: 1024px) 210px, 31vw" className="object-cover" />
          </div>
          <div className="relative col-span-4 row-span-2 overflow-hidden rounded-3xl">
            <Image
              src="/images/people/students-laptop.webp"
              alt="Students studying together with a laptop"
              fill
              sizes="(min-width: 1024px) 420px, 62vw"
              className="object-cover object-[center_35%]"
            />
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
