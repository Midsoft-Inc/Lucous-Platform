import type { Metadata } from "next";
import { BookOpen, Sparkles, Trophy, Users } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { BadgeMedal, LevelRing, StreakFlame, XpBar } from "@/components/ui/gamification";
import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import {
  Container,
  EmptyState,
  SectionHeading,
  Skeleton,
  StatCard,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui/misc";
import { Progress } from "@/components/ui/progress";
import { StyleguideInteractive } from "./interactive";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const swatches = [
  ["bg", "bg-bg"],
  ["surface", "bg-surface"],
  ["border", "bg-border"],
  ["text", "bg-text"],
  ["muted", "bg-muted"],
  ["primary", "bg-primary"],
  ["primary-soft", "bg-primary-soft"],
  ["accent", "bg-accent"],
  ["accent-soft", "bg-accent-soft"],
  ["success", "bg-success"],
  ["warning", "bg-warning"],
  ["danger", "bg-danger"],
] as const;

export default function StyleguidePage() {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-bg/70 backdrop-blur-xl">
        <Container className="flex h-16 items-center justify-between">
          <Logo />
          <ThemeToggle />
        </Container>
      </header>

      <main id="main">
        <section className="relative isolate overflow-hidden py-20">
          <GlowBlobs />
          <Container>
            <SectionHeading
              eyebrow="Design system"
              title={
                <>
                  Calm, warm, <em className="text-gradient">quietly premium</em>
                </>
              }
              description="Tokens and primitives used across the Lucous website and every dashboard."
            />
          </Container>
        </section>

        <Container className="flex flex-col gap-16 pb-24">
          <section aria-labelledby="colors">
            <h2 id="colors" className="mb-6 text-3xl">Colour tokens</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {swatches.map(([name, cls]) => (
                <div key={name} className="overflow-hidden rounded-2xl border border-border bg-surface">
                  <div className={`h-16 ${cls}`} />
                  <p className="px-3 py-2 font-mono text-xs text-muted">--{name}</p>
                </div>
              ))}
              <div className="overflow-hidden rounded-2xl border border-border bg-surface">
                <div className="h-16 bg-brand" />
                <p className="px-3 py-2 font-mono text-xs text-muted">gradient</p>
              </div>
            </div>
          </section>

          <section aria-labelledby="type">
            <h2 id="type" className="mb-6 text-3xl">Typography</h2>
            <div className="flex flex-col gap-4">
              <p className="font-serif text-6xl tracking-tightest">Display serif</p>
              <p className="font-serif text-4xl tracking-tight">Heading — Instrument Serif</p>
              <p className="max-w-2xl text-lg text-muted">
                Body copy in Inter. Hindi falls back to Noto Sans Devanagari:{" "}
                <span lang="hi">सीखना अब खेल जैसा।</span>
              </p>
            </div>
          </section>

          <section aria-labelledby="buttons">
            <h2 id="buttons" className="mb-6 text-3xl">Buttons</h2>
            <div className="flex flex-wrap items-center gap-3">
              <Button>Primary</Button>
              <Button variant="gradient">Gradient</Button>
              <Button variant="brand">Brand</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="soft">Soft</Button>
              <Button variant="danger">Danger</Button>
              <Button loading>Loading</Button>
              <Button size="sm">Small</Button>
              <Button size="lg">Large</Button>
            </div>
          </section>

          <section aria-labelledby="forms" className="grid gap-8 md:grid-cols-2">
            <div>
              <h2 id="forms" className="mb-6 text-3xl">Inputs</h2>
              <div className="flex flex-col gap-5">
                <Field label="Full name" htmlFor="sg-name" required hint="As it should appear on your certificate.">
                  <Input id="sg-name" placeholder="Rahul Sharma" />
                </Field>
                <Field label="Email" htmlFor="sg-email" error="Enter a valid email address">
                  <Input id="sg-email" aria-invalid defaultValue="rahul@" aria-describedby="sg-email-error" />
                </Field>
                <Field label="Level" htmlFor="sg-level">
                  <Select id="sg-level" defaultValue="BEGINNER">
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </Select>
                </Field>
                <Field label="Message" htmlFor="sg-msg">
                  <Textarea id="sg-msg" placeholder="Tell us a little…" />
                </Field>
              </div>
            </div>
            <StyleguideInteractive />
          </section>

          <section aria-labelledby="cards">
            <h2 id="cards" className="mb-6 text-3xl">Cards & stats</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Revenue" value="₹4.2L" hint="+12% this month" icon={<Sparkles />} />
              <StatCard label="Learners" value="1,284" icon={<Users />} />
              <StatCard label="Courses" value="18" icon={<BookOpen />} />
              <StatCard label="Badges earned" value="342" icon={<Trophy />} />
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Card interactive>
                <CardHeader>
                  <div className="flex gap-2">
                    <Badge variant="primary">Beginner</Badge>
                    <Badge variant="accent">Mathematics</Badge>
                  </div>
                  <CardTitle>Number sense, the fun way</CardTitle>
                  <CardDescription>Hover me — cards lift softly.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Progress value={64} />
                </CardContent>
                <CardFooter>
                  <Button size="sm">Continue</Button>
                </CardFooter>
              </Card>
              <Card className="p-6">
                <div className="flex flex-col gap-3">
                  <Skeleton className="h-6 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-10 w-32 rounded-full" />
                </div>
              </Card>
            </div>
          </section>

          <section aria-labelledby="game">
            <h2 id="game" className="mb-6 text-3xl">Gamification</h2>
            <Card className="grid gap-8 p-6 md:grid-cols-[auto_1fr_auto] md:items-center">
              <LevelRing xp={430} />
              <XpBar xp={430} />
              <StreakFlame days={7} />
            </Card>
            <div className="mt-4 grid grid-cols-3 gap-6 sm:grid-cols-6">
              <BadgeMedal name="First steps" description="Finished a lesson" />
              <BadgeMedal name="On fire" description="7-day streak" />
              <BadgeMedal name="Sharpshooter" description="100% in a game" />
              <BadgeMedal name="Scholar" description="Finish a course" earned={false} />
            </div>
          </section>

          <section aria-labelledby="table">
            <h2 id="table" className="mb-6 text-3xl">Table</h2>
            <Card className="p-6">
              <Table>
                <THead>
                  <tr>
                    <TH>Learner</TH>
                    <TH>Course</TH>
                    <TH className="text-right">Progress</TH>
                  </tr>
                </THead>
                <TBody>
                  <TR>
                    <TD className="font-medium">Aarav Mehta</TD>
                    <TD className="text-muted">Number sense</TD>
                    <TD className="text-right tabular-nums">82%</TD>
                  </TR>
                  <TR>
                    <TD className="font-medium">Diya Iyer</TD>
                    <TD className="text-muted">Creative coding</TD>
                    <TD className="text-right tabular-nums">45%</TD>
                  </TR>
                </TBody>
              </Table>
            </Card>
          </section>

          <section aria-labelledby="empty">
            <h2 id="empty" className="mb-6 text-3xl">Empty state</h2>
            <EmptyState
              icon={<BookOpen />}
              title="No courses yet"
              description="When you enrol in a course it will show up here."
              action={<Button size="sm">Browse courses</Button>}
            />
          </section>
        </Container>
      </main>
    </div>
  );
}
