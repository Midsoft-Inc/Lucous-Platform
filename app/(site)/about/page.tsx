import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, Gamepad2, HeartHandshake, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Container, SectionHeading } from "@/components/ui/misc";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/motion";

export const metadata: Metadata = {
  title: "About",
  description: "Lucous makes learning feel like play, with calm, focused courses built for Indian learners.",
};

const VALUES = [
  { icon: Sparkles, title: "Joy first", body: "Curiosity grows when learning is fun. Games and challenges are built into every level, not bolted on." },
  { icon: Compass, title: "Clarity over noise", body: "No endless feeds or distractions — a calm space with one clear next step." },
  { icon: Gamepad2, title: "Practice that sticks", body: "Short explanations followed by play and practice, so ideas move from 'seen it' to 'got it'." },
  { icon: HeartHandshake, title: "Families together", body: "Parents and teachers see the same progress the learner does, so everyone can help." },
];

export default function AboutPage() {
  return (
    <>
      <section className="relative isolate -mt-[72px] overflow-hidden pt-[72px] grain">
        <GlowBlobs />
        <Container className="py-24 sm:py-32">
          <Reveal>
            <SectionHeading
              eyebrow="About Lucous"
              title={
                <>
                  We believe learning should feel <em className="text-gradient">like play</em>
                </>
              }
              description="Lucous is an Indian learning platform that pairs expert teaching with interactive games, real assignments and honest progress tracking — so learners build confidence, not just completion certificates."
            />
          </Reveal>
        </Container>
      </section>

      <section className="py-16">
        <Container>
          <RevealGroup className="grid gap-4 sm:grid-cols-2">
            {VALUES.map((v) => (
              <RevealItem key={v.title} className="rounded-3xl border border-border bg-surface p-8 shadow-card">
                <v.icon className="size-6 text-primary" aria-hidden />
                <h2 className="mt-4 text-3xl">{v.title}</h2>
                <p className="mt-3 leading-relaxed text-muted">{v.body}</p>
              </RevealItem>
            ))}
          </RevealGroup>
        </Container>
      </section>

      <section className="py-16">
        <Container className="flex flex-col items-center text-center">
          <h2 className="max-w-2xl font-serif text-4xl tracking-tight sm:text-5xl">Come learn with us</h2>
          <p className="mt-4 max-w-md text-muted">Explore our courses, or reach out — we&rsquo;d love to hear from you.</p>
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
