import { NextResponse, type NextRequest } from "next/server";
import { storage } from "@/lib/storage";

/**
 * Serves public files (avatars, thumbnails) when using the local storage driver.
 * With Cloudinary, public files are served directly from Cloudinary's CDN.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const joined = key.join("/");
  let data: Buffer | null = null;
  try {
    data = await storage.get(joined, "public");
  } catch {
    data = null;
  }
  if (!data) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": storage.contentType(joined),
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
