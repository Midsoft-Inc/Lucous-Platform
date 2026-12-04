import { NextResponse, type NextRequest } from "next/server";
import { getOptionalUser } from "@/lib/auth/session";
import { connectDB } from "@/lib/db";
import { GAME_TEMPLATE_HTML } from "@/lib/templates/game-template";
import { SIMULATION_TEMPLATE_HTML } from "@/lib/templates/simulation-template";

const TEMPLATES: Record<string, { file: string; html: string }> = {
  game: { file: "lucous-game-template.html", html: GAME_TEMPLATE_HTML },
  simulation: { file: "lucous-simulation-template.html", html: SIMULATION_TEMPLATE_HTML },
};

/** Download a starter HTML template (game or simulation) for teachers and admins. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const template = TEMPLATES[kind];
  if (!template) return NextResponse.json({ success: false, data: null, error: { message: "Unknown template", code: "NOT_FOUND" } }, { status: 404 });
  await connectDB();
  const user = await getOptionalUser(req);
  if (!user || (user.role !== "TEACHER" && user.role !== "ADMIN")) {
    return NextResponse.json({ success: false, data: null, error: { message: "Forbidden", code: "FORBIDDEN" } }, { status: 403 });
  }
  return new NextResponse(template.html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${template.file}"`,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
