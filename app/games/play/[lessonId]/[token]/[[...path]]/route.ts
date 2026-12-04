import path from "path";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db";
import { verifyGameToken } from "@/lib/game-token";
import { isKnownType, mimeFor } from "@/lib/mime";
import { storage } from "@/lib/storage";
import { isObjectId } from "@/lib/validators";
import { Lesson } from "@/models";

export const dynamic = "force-dynamic";

/**
 * Serves teacher-uploaded HTML games from an isolated path. Access is granted by
 * a short-lived signed token in the URL (lib/game-token.ts), issued only after
 * the course-access check. Every response carries a CSP `sandbox allow-scripts`
 * directive, so even when opened directly the game runs in an opaque origin
 * with no access to Lucous cookies, storage or DOM. The player also embeds it
 * with <iframe sandbox="allow-scripts">.
 */
const GAME_CSP = [
  "sandbox allow-scripts",
  "default-src 'self' data: blob:",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https:",
  "style-src 'self' 'unsafe-inline' https:",
  "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob: https:",
  "font-src 'self' data: https:",
  "connect-src 'self' data: blob:",
  "frame-ancestors 'self'",
  "form-action 'none'",
  "base-uri 'self'",
].join("; ");

function textResponse(message: string, status: number) {
  return new NextResponse(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}

type Params = Promise<{ lessonId: string; token: string; path?: string[] }>;

export async function GET(_req: NextRequest, { params }: { params: Params }) {
  const { lessonId, token, path: parts = [] } = await params;
  if (!isObjectId(lessonId)) return textResponse("Not found", 404);
  if (!verifyGameToken(lessonId, token)) return textResponse("This game link has expired. Reload the lesson to play again.", 403);

  await connectDB();
  const lesson = await Lesson.findById(lessonId).select("type gameStorageKey gameEntry").lean();
  if (!lesson || (lesson.type !== "game" && lesson.type !== "simulation") || !lesson.gameStorageKey) return textResponse("Not found", 404);

  // Resolve the requested file inside the game's folder; reject traversal and unknown types.
  const requested = parts.length ? parts.map(decodeURIComponent).join("/") : (lesson.gameEntry ?? "index.html");
  const normalised = path.posix.normalize(requested).replace(/^\/+/, "");
  if (!normalised || normalised.startsWith("..") || normalised.includes("/../") || !isKnownType(normalised)) {
    return textResponse("Not found", 404);
  }

  let data: Buffer | null = null;
  try {
    data = await storage.get(`${lesson.gameStorageKey}/${normalised}`, "private");
  } catch {
    data = null;
  }
  if (!data) return textResponse("Not found", 404);

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": mimeFor(normalised),
      "Content-Security-Policy": GAME_CSP,
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "private, max-age=300",
    },
  });
}
