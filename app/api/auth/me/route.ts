import { ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  const user = await requireUser(req, { allowPendingPasswordChange: true });
  return ok({ user });
});
