import { Errors, ok, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { requireLessonAccess } from "@/lib/course-access";
import { gamePlayUrl } from "@/lib/game-token";
import { rateLimit } from "@/lib/rate-limit";
import { storage } from "@/lib/storage";
import { readForm, readUpload } from "@/lib/uploads";
import { importGame } from "@/services/game-import";

export const maxDuration = 60;

/** "Import HTML": upload a .html or .zip (max 25 MB) for a game or simulation lesson. */
export const POST = route<{ lessonId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  await rateLimit({ key: `game-upload:${user.id}`, limit: 30, windowSec: 60 * 60 });
  const { lesson } = await requireLessonAccess(user, params.lessonId);
  if (lesson.type !== "game" && lesson.type !== "simulation") throw Errors.badRequest("Only game and simulation lessons take an HTML package");

  const file = await readUpload(await readForm(req), "file", { allowed: ["html", "zip"], maxBytes: 25 * 1024 * 1024, label: "game file" });
  const result = await importGame(String(lesson._id), file);

  const previous = lesson.gameStorageKey;
  lesson.gameStorageKey = result.prefix;
  lesson.set("activityKey", undefined); // an uploaded package replaces any built-in activity
  lesson.gameEntry = result.entry;
  lesson.gameFileUrl = `/games/play/${String(lesson._id)}/`;
  await lesson.save();
  if (previous && previous !== result.prefix) await storage.removePrefix(previous).catch(() => undefined);

  await audit({ action: "game.uploaded", actor: user.id, actorRole: user.role, entityType: "Lesson", entityId: lesson._id, meta: { files: result.fileCount, skipped: result.skipped.length } });
  return ok({
    previewUrl: gamePlayUrl(String(lesson._id), user.id, result.entry),
    fileCount: result.fileCount,
    skipped: result.skipped.slice(0, 20),
  });
});
