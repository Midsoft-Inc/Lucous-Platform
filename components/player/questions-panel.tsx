"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageCircleQuestion, Send, Trash2, X } from "lucide-react";
import { toast } from "@/lib/client/toast";
import { api, ClientApiError } from "@/lib/client/api";
import type { QuestionView } from "@/lib/questions";
import { cn } from "@/lib/utils";
import { QuestionItem } from "@/components/questions/question-item";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

type Props = { courseId: string; lessonId: string; lessonTitle: string; topics: string[]; onClose: () => void; onOpenLesson: (id: string) => void };

/** "Ask teacher": ask about this lesson, and read everyone's questions and the teacher's answers. */
export function QuestionsPanel({ courseId, lessonId, lessonTitle, topics, onClose, onOpenLesson }: Props) {
  const [tab, setTab] = useState<"lesson" | "mine">("lesson");
  const [list, setList] = useState<QuestionView[] | null>(null);
  const [text, setText] = useState("");
  const [topic, setTopic] = useState(topics[0] ?? "");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setList(null);
    try {
      const qs = new URLSearchParams({ courseId, ...(tab === "mine" ? { mine: "1" } : { lessonId }) });
      const res = await api<{ questions: QuestionView[] }>(`/api/student/questions?${qs}`);
      setList(res.questions);
    } catch {
      setList([]);
      toast.error("Couldn't load questions.");
    }
  }, [courseId, lessonId, tab]);

  useEffect(() => {
    void load();
  }, [load]);

  async function ask() {
    if (text.trim().length < 5) {
      toast.error("Please write your question in a little more detail.");
      return;
    }
    setSending(true);
    try {
      const res = await api<{ question: QuestionView }>("/api/student/questions", { method: "POST", json: { lessonId, topic, text } });
      setText("");
      if (tab === "lesson") setList((l) => [res.question, ...(l ?? [])]);
      else setTab("lesson");
      toast.success("Question sent", { description: "Your teacher will answer it here." });
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't send your question.");
    } finally {
      setSending(false);
    }
  }

  async function remove(id: string) {
    try {
      await api(`/api/student/questions/${id}`, { method: "DELETE" });
      setList((l) => (l ?? []).filter((q) => q.id !== id));
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't delete the question.");
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <p className="flex items-center gap-2 font-semibold">
          <MessageCircleQuestion className="size-4 text-primary" aria-hidden /> Ask teacher
        </p>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close questions">
          <X />
        </Button>
      </div>

      <div className="border-b border-border p-4">
        <p className="mb-2 truncate text-xs text-muted">
          About: <span className="font-medium text-text">{lessonTitle}</span>
        </p>
        {topics.length > 0 && (
          <label className="mb-2 block">
            <span className="sr-only">Topic</span>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
            >
              {topics.map((t) => (
                <option key={t} value={t}>
                  Topic: {t}
                </option>
              ))}
              <option value="">General question</option>
            </select>
          </label>
        )}
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              void ask();
            }
          }}
          placeholder="What would you like to ask? Explain what you didn't understand."
          className="min-h-[90px] text-sm"
          maxLength={2000}
          aria-label="Your question"
        />
        <div className="mt-2 flex justify-end">
          <Button size="sm" onClick={() => void ask()} loading={sending}>
            <Send /> Send question
          </Button>
        </div>
      </div>

      <div className="flex gap-1 border-b border-border px-4 py-2" role="tablist">
        {(
          [
            ["lesson", "This lesson"],
            ["mine", "My questions"],
          ] as const
        ).map(([v, label]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={tab === v}
            onClick={() => setTab(v)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
              tab === v ? "bg-primary text-primary-fg" : "text-muted hover:bg-surface-2 hover:text-text",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 scrollbar-thin">
        {list === null ? (
          <p className="py-8 text-center text-sm text-muted">Loading…</p>
        ) : list.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            {tab === "lesson" ? "No questions on this lesson yet. Be the first to ask!" : "You haven't asked anything in this course yet."}
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {list.map((q) => (
              <QuestionItem
                key={q.id}
                q={q}
                context={tab === "mine"}
                actions={
                  q.mine && !q.answer ? (
                    <Button variant="ghost" size="icon-sm" onClick={() => void remove(q.id)} aria-label="Delete my question">
                      <Trash2 />
                    </Button>
                  ) : undefined
                }
              >
                {tab === "mine" && q.lesson.id !== lessonId && (
                  <button type="button" onClick={() => onOpenLesson(q.lesson.id)} className="mt-2 text-xs font-medium text-primary hover:underline">
                    Open this lesson
                  </button>
                )}
              </QuestionItem>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
