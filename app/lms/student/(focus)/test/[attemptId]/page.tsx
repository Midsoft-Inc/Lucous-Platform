import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TestResult } from "@/components/tests/test-result";
import { TestRunner } from "@/components/tests/test-runner";
import { requirePageUser } from "@/lib/auth/session";
import { getAttemptView } from "@/lib/queries/quiz";
import { isObjectId } from "@/lib/validators";

export const metadata: Metadata = { title: "Test" };
export const dynamic = "force-dynamic";

export default async function TestAttemptPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const user = await requirePageUser(["STUDENT"]);
  const { attemptId } = await params;
  if (!isObjectId(attemptId)) notFound();
  const attempt = await getAttemptView(user.id, attemptId);
  if (!attempt) notFound();
  return attempt.status === "submitted" ? <TestResult attempt={attempt} /> : <TestRunner key={attempt.id} attempt={attempt} />;
}
