"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AlertTriangle, Eye, GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { BuilderData, BuilderLesson } from "@/lib/queries/teacher";
import { api, ClientApiError } from "@/lib/client/api";
import { LESSON_META } from "@/lib/lesson-meta";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/misc";
import { LessonDialog } from "./lesson-dialog";

type Module = BuilderData["modules"][number];

function useDndSensors() {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
}

export function CurriculumEditor({ courseId, modules: initial, testsBasePath }: { courseId: string; modules: Module[]; testsBasePath: string }) {
  const router = useRouter();
  const [modules, setModules] = useState(initial);
  const [dialog, setDialog] = useState<{ moduleId: string; lesson: BuilderLesson | null } | null>(null);
  const [adding, setAdding] = useState(false);
  const sensors = useDndSensors();

  useEffect(() => setModules(initial), [initial]);

  async function persist(next: Module[]) {
    setModules(next);
    try {
      await api(`/api/teacher/courses/${courseId}/reorder`, {
        method: "PUT",
        json: { modules: next.map((m) => ({ id: m.id, lessons: m.lessons.map((l) => l.id) })) },
      });
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't save the new order");
      setModules(initial);
    }
  }

  function onModuleDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const from = modules.findIndex((m) => m.id === e.active.id);
    const to = modules.findIndex((m) => m.id === e.over!.id);
    if (from >= 0 && to >= 0) void persist(arrayMove(modules, from, to));
  }

  function onLessonDragEnd(moduleId: string, e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    void persist(
      modules.map((m) => {
        if (m.id !== moduleId) return m;
        const from = m.lessons.findIndex((l) => l.id === e.active.id);
        const to = m.lessons.findIndex((l) => l.id === e.over!.id);
        return from >= 0 && to >= 0 ? { ...m, lessons: arrayMove(m.lessons, from, to) } : m;
      }),
    );
  }

  async function addModule() {
    setAdding(true);
    try {
      await api(`/api/teacher/courses/${courseId}/modules`, { method: "POST", json: { title: `Level ${modules.length + 1}` } });
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't add a level");
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">Drag the handles to reorder levels and lessons. Use “Edit → Level” to move a lesson to another level.</p>
      {modules.length === 0 && <EmptyState title="No levels yet" description="Add a level, then add lessons to it." />}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onModuleDragEnd}>
        <SortableContext items={modules.map((m) => m.id)} strategy={verticalListSortingStrategy}>
          {modules.map((m) => (
            <ModuleCard
              key={m.id}
              module={m}
              onLessonDragEnd={(e) => onLessonDragEnd(m.id, e)}
              onAddLesson={() => setDialog({ moduleId: m.id, lesson: null })}
              onEditLesson={(lesson) => setDialog({ moduleId: m.id, lesson })}
              testsBasePath={testsBasePath}
            />
          ))}
        </SortableContext>
      </DndContext>
      <Button variant="secondary" onClick={() => void addModule()} loading={adding} className="self-start">
        <Plus /> Add level
      </Button>
      {dialog && (
        <LessonDialog
          key={dialog.lesson?.id ?? `new-${dialog.moduleId}`}
          open
          onOpenChange={(o) => !o && setDialog(null)}
          moduleId={dialog.moduleId}
          modules={modules.map((m) => ({ id: m.id, title: m.title }))}
          lesson={dialog.lesson}
          testsBasePath={testsBasePath}
        />
      )}
    </div>
  );
}

function ModuleCard({
  module: m,
  onLessonDragEnd,
  onAddLesson,
  onEditLesson,
  testsBasePath,
}: {
  module: Module;
  onLessonDragEnd: (e: DragEndEvent) => void;
  onAddLesson: () => void;
  onEditLesson: (l: BuilderLesson) => void;
  testsBasePath: string;
}) {
  const router = useRouter();
  const sortable = useSortable({ id: m.id });
  const sensors = useDndSensors();
  const [title, setTitle] = useState(m.title);
  useEffect(() => setTitle(m.title), [m.title]);

  async function rename() {
    if (!title.trim() || title === m.title) return setTitle(m.title);
    try {
      await api(`/api/teacher/modules/${m.id}`, { method: "PATCH", json: { title } });
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't rename");
      setTitle(m.title);
    }
  }

  async function remove() {
    try {
      await api(`/api/teacher/modules/${m.id}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't delete");
      return false;
    }
  }

  return (
    <section
      ref={sortable.setNodeRef}
      style={{ transform: CSS.Transform.toString(sortable.transform), transition: sortable.transition }}
      className={cn("rounded-2xl border border-border bg-surface shadow-soft", sortable.isDragging && "relative z-10 shadow-lift")}
      aria-label={m.title}
    >
      <header className="flex items-center gap-2 border-b border-border p-3">
        <button type="button" {...sortable.attributes} {...sortable.listeners} className="cursor-grab rounded-lg p-1.5 text-muted hover:bg-text/5 active:cursor-grabbing" aria-label={`Drag ${m.title}`}>
          <GripVertical className="size-4" />
        </button>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => void rename()}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          className="h-9 flex-1 border-transparent bg-transparent px-2 font-medium shadow-none hover:border-border"
          aria-label="Level title"
        />
        <span className="hidden text-xs text-muted sm:inline">{m.lessons.length} lessons</span>
        <ConfirmButton
          variant="ghost"
          size="icon-sm"
          aria-label={`Delete ${m.title}`}
          title={`Delete “${m.title}”?`}
          description="Only empty levels can be deleted."
          confirmLabel="Delete level"
          onConfirm={remove}
        >
          <Trash2 />
        </ConfirmButton>
      </header>
      <div className="p-2">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onLessonDragEnd}>
          <SortableContext items={m.lessons.map((l) => l.id)} strategy={verticalListSortingStrategy}>
            <ul className="flex flex-col gap-1">
              {m.lessons.map((l) => (
                <LessonRow key={l.id} lesson={l} onEdit={() => onEditLesson(l)} testsBasePath={testsBasePath} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
        <Button variant="ghost" size="sm" className="mt-1" onClick={onAddLesson}>
          <Plus /> Add lesson
        </Button>
      </div>
    </section>
  );
}

function LessonRow({ lesson: l, onEdit, testsBasePath }: { lesson: BuilderLesson; onEdit: () => void; testsBasePath: string }) {
  const router = useRouter();
  const sortable = useSortable({ id: l.id });
  const Icon = LESSON_META[l.type].icon;
  const missing =
    (l.type === "video" && !l.youtubeId) ||
    ((l.type === "game" || l.type === "simulation") && !l.hasGame) ||
    ((l.type === "quiz" || l.type === "exam") && (l.quiz?.questions ?? 0) === 0);

  async function remove() {
    try {
      await api(`/api/teacher/lessons/${l.id}`, { method: "DELETE" });
      toast.success("Lesson deleted");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't delete");
      return false;
    }
  }

  return (
    <li
      ref={sortable.setNodeRef}
      style={{ transform: CSS.Transform.toString(sortable.transform), transition: sortable.transition }}
      className={cn("flex items-center gap-2 rounded-xl px-1 py-1.5 hover:bg-text/[0.03]", sortable.isDragging && "relative z-10 bg-surface shadow-lift")}
    >
      <button type="button" {...sortable.attributes} {...sortable.listeners} className="cursor-grab rounded-lg p-1.5 text-muted hover:bg-text/5" aria-label={`Drag ${l.title}`}>
        <GripVertical className="size-4" />
      </button>
      <Icon className="size-4 shrink-0 text-muted" aria-hidden />
      <span className="min-w-0 flex-1 truncate text-sm">{l.title}</span>
      <div className="hidden items-center gap-1.5 md:flex">
        {missing && (
          <Badge variant="warning">
            <AlertTriangle /> {l.type === "video" ? "No video" : l.type === "quiz" || l.type === "exam" ? "No questions" : "No HTML file"}
          </Badge>
        )}
        {l.isPreview && <Badge variant="primary"><Eye /> Preview</Badge>}
        {l.assignment && <Badge variant="outline">{l.assignment.submissions} submissions</Badge>}
        {l.quiz && (
          <Badge variant="outline">
            {l.quiz.questions} Q · {l.quiz.attempts} attempts
          </Badge>
        )}
        {l.topics.slice(0, 2).map((t) => (
          <Badge key={t} variant="accent">
            {t}
          </Badge>
        ))}
      </div>
      {l.quiz && (
        <Button asChild variant="soft" size="sm" className="hidden sm:inline-flex">
          <Link href={`${testsBasePath}/${l.quiz.id}`}>Questions</Link>
        </Button>
      )}
      <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label={`Edit ${l.title}`}>
        <Pencil />
      </Button>
      <ConfirmButton
        variant="ghost"
        size="icon-sm"
        aria-label={`Delete ${l.title}`}
        title={`Delete “${l.title}”?`}
        description="Progress, scores and files for this lesson will be removed."
        confirmLabel="Delete lesson"
        onConfirm={remove}
      >
        <Trash2 />
      </ConfirmButton>
    </li>
  );
}
