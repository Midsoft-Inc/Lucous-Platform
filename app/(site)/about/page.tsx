import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Compass, Gamepad2, HeartHandshake, Layers3, Sparkles, Target } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { Button } from "@/components/ui/button";
import { Container, SectionHeading } from "@/components/ui/misc";
import { RevealGroup, RevealItem } from "@/components/ui/motion";

export const metadata: Metadata = {
  title: "About",
  description: "Lucous makes learning feel like play, with videos, simulations, games and progress tracking built for Indian learners.",
};

const VALUES = [
  { icon: Sparkles, title: "Joy first", body: "Curiosity grows when learning is fun. Games and challenges are built into every chapter, not bolted on." },
  { icon: Compass, title: "Clarity over noise", body: "No endless feeds or distractions. A calm space with one clear next step at all times." },
  { icon: Gamepad2, title: "Practice that sticks", body: "Short explanations followed by exploration and play, so ideas move from seen it to got it." },
  { icon: HeartHandshake, title: "Families together", body: "Parents and teachers see the same progress the learner does, so everyone can help." },
];

const DIFFERENCE = [
  { icon: Layers3, title: "Everything in one path", body: "Video, simulation, game, quiz and worksheet for every chapter, in the right order." },
  { icon: Target, title: "Progress you can act on", body: "Scores roll up by topic, so learners and parents know exactly what to revise next." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About Lucous"
        title={
          <>
            We believe learning should feel <span className="text-gradient">like play</span>
          </>
        }
        description="Lucous is an Indian learning platform that brings videos, hands-on simulations, educational games, quizzes and graded assignments together, so learners build real confidence."
        image={{ src: "/images/people/teacher-with-students.webp", alt: "A teacher explaining a lesson to a group of students in uniform" }}
      />

      <section className="section">
        <Container>
          <SectionHeading eyebrow="What we value" title="Built around how children learn" />
          <RevealGroup className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v) => (
              <RevealItem key={v.title} className="surface-pop p-6">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <v.icon className="size-5" aria-hidden />
                </span>
                <h2 className="t-h3 mt-5">{v.title}</h2>
                <p className="t-small mt-1.5">{v.body}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      <section className="section border-y border-border bg-surface-2/60">
        <Container className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div className="flex flex-col gap-8">
            <SectionHeading
              eyebrow="Why Lucous"
              title="The only platform that combines it all"
              description="Most platforms give you videos. Some give you quizzes. Lucous brings videos, simulations, games, assessments and parent reporting together in one place."
            />
            <div className="relative aspect-[3/2] overflow-hidden rounded-3xl shadow-card">
              <Image
                src="/images/people/girls-uniform.webp"
                alt="A group of smiling schoolgirls in their uniforms"
                fill
                sizes="(min-width: 1024px) 560px, 92vw"
                className="object-cover"
              />
            </div>
          </div>
          <div className="grid gap-5">
            {DIFFERENCE.map((d) => (
              <div key={d.title} className="surface-pop flex gap-4 p-6">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success">
                  <d.icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="t-h3">{d.title}</h3>
                  <p className="t-small mt-1">{d.body}</p>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="section">
        <Container className="flex flex-col items-center text-center">
          <h2 className="t-h2 max-w-2xl">Come learn with us</h2>
          <p className="t-lead mt-3 max-w-md">Explore our courses or reach out. We&rsquo;d love to hear from you.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/courses">
                Browse courses <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/contact">Contact us</Link>
            </Button>
          </div>
        </Container>
      </section>
    </>
  );
}
