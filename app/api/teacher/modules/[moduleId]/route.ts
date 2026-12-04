import { ApiError, ok, parseBody, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { requireModuleAccess } from "@/lib/course-access";
import { ModuleSchema } from "@/lib/schemas/course";
import { Lesson } from "@/models";

export const PATCH = route<{ moduleId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const { mod } = await requireModuleAccess(user, params.moduleId);
  const body = await parseBody(req, ModuleSchema.partial());
  Object.assign(mod, body);
  await mod.save();
  return ok({ id: String(mod._id), title: mod.title, description: mod.description });
});

/** Delete an empty module. Move or delete its lessons first. */
export const DELETE = route<{ moduleId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const { mod } = await requireModuleAccess(user, params.moduleId);
  if (await Lesson.exists({ module: mod._id })) {
    throw new ApiError(409, "Move or delete this level's lessons before deleting it.", "MODULE_NOT_EMPTY");
  }
  await mod.deleteOne();
  return ok({ deleted: true });
});
