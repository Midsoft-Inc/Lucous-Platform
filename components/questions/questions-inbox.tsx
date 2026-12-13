"use client";

import { useState } from "react";
import { MessageCircleQuestion, Pencil, Send, Trash2 } from "lucide-react";
import { toast } from "@/lib/client/toast";
import { api, ClientApiError } from "@/lib/client/api";
import type { QuestionView } from "@/lib/questions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/misc";
import { QuestionItem } from "./question-item";

/** Teacher inbox: answer students' questions in place. */
export function QuestionsInbox({ initial }: { initial: QuestionView[] }) {
  const [items, setItems] = useState(initial);
  if (items.length === 0) return <EmptyState icon={<MessageCircleQuestion />} title="No questions here" description="Questions students ask from their lessons appear here." />;
  return (
    <div className="flex flex-col gap-3">
      {items.map((q) => (
        <InboxItem
          key={q.id}
          q={q}
          onChange={(next) => setItems((list) => list.map((x) => (x.id === next.id ? next : x)))}
          onDelete={() => setItems((list) => list.filter((x) => x.id !== q.id))}
        />
      ))}
    </div>
  );
}

function InboxItem({ q, onChange, onDelete }: { q: QuestionView; onChange: (q: QuestionView) => void; onDelete: () => void }) {
  const [editing, setEditing] = useState(!q.answer);
  const [text, setText] = useState(q.answer?.text ?? "");
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!text.trim()) return toast.error("Write an answer first.");
    setSaving(true);
    try {
      const res = await api<{ question: QuestionView }>(`/api/teacher/questions/${q.id}`, { method: "PATCH", json: { answer: text } });
      onChange(res.question);
      setEditing(false);
      toast.success("Answer sent", { description: `${q.student.name} will see it in the lesson.` });
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't save the answer.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm("Delete this question? The student will no longer see it.")) return;
    try {
      await api(`/api/teacher/questions/${q.id}`, { method: "DELETE" });
      onDelete();
    } catch (err) {
      toast.error(err instanceof ClientApiError ? err.message : "Couldn't delete the question.");
    }
  }

  return (
    <QuestionItem
      q={editing ? { ...q, answer: null } : q}
      context
      actions={
        <div className="flex gap-1">
          {q.answer && !editing && (
            <Button variant="ghost" size="icon-sm" onClick={() => setEditing(true)} aria-label="Edit answer">
              <Pencil />
            </Button>
          )}
          <Button variant="ghost" size="icon-sm" onClick={() => void remove()} aria-label="Delete question">
            <Trash2 />
          </Button>
        </div>
      }
    >
      {editing && (
        <div className="mt-3">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                void save();
              }
            }}
            placeholder={`Answer ${q.student.name.split(" ")[0]}…`}
            className="min-h-[90px] text-sm"
            maxLength={5000}
            aria-label="Your answer"
          />
          <div className="mt-2 flex justify-end gap-2">
            {q.answer && (
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            )}
            <Button size="sm" onClick={() => void save()} loading={saving}>
              <Send /> {q.answer ? "Update answer" : "Send answer"}
            </Button>
          </div>
        </div>
      )}
    </QuestionItem>
  );
}
