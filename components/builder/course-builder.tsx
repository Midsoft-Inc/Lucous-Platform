"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, FileText, ListTree, Rocket, Undo2, Users } from "lucide-react";
import { toast } from "sonner";
import type { BuilderData } from "@/lib/queries/teacher";
import { api, ClientApiError } from "@/lib/client/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CurriculumEditor } from "./curriculum-editor";
import { DetailsForm } from "./details-form";
import { EventsEditor } from "./events-editor";

type Props = { data: BuilderData; isAdmin?: boolean; backHref: string };

export function CourseBuilder({ data, isAdmin = false, backHref }: Props) {
  const router = useRouter();
  const [publishing, setPublishing] = useState(false);
  const published = data.course.status === "PUBLISHED";
  const lessonCount = data.modules.reduce((n, m) => n + m.lessons.length, 0);

  async function togglePublish() {
    setPublishing(true);
    try {
      await api(`/api/teacher/courses/${data.course.id}`, { method: "PATCH", json: { status: published ? "DRAFT" : "PUBLISHED" } });
      toast.success(published ? "Course moved to draft" : "Course published 🎉");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't update the status");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div>
      <Link href={backHref} className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-text">
        <ArrowLeft className="size-4" aria-hidden /> All courses
      </Link>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {published ? <Badge variant="success">Published</Badge> : <Badge variant="neutral">Draft</Badge>}
            <Badge variant="outline">
              <Users /> {data.course.students} students
            </Badge>
            <Badge variant="outline">{lessonCount} lessons</Badge>
          </div>
          <h1 className="mt-3 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">{data.course.title}</h1>
        </div>
        <Button variant={published ? "secondary" : "gradient"} onClick={() => void togglePublish()} loading={publishing}>
          {published ? <Undo2 /> : <Rocket />} {published ? "Unpublish" : "Publish"}
        </Button>
      </div>

      <Tabs defaultValue="curriculum">
        <TabsList>
          <TabsTrigger value="curriculum"><ListTree /> Curriculum</TabsTrigger>
          <TabsTrigger value="details"><FileText /> Details</TabsTrigger>
          <TabsTrigger value="events"><CalendarDays /> Events</TabsTrigger>
        </TabsList>
        <TabsContent value="curriculum">
          <CurriculumEditor courseId={data.course.id} modules={data.modules} testsBasePath={isAdmin ? "/lms/admin/tests" : "/lms/teacher/tests"} />
        </TabsContent>
        <TabsContent value="details">
          <DetailsForm data={data} isAdmin={isAdmin} afterDeleteHref={backHref} />
        </TabsContent>
        <TabsContent value="events">
          <EventsEditor courseId={data.course.id} events={data.events} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
