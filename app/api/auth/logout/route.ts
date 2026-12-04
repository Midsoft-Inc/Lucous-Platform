import { NextResponse } from "next/server";
import { route, type ApiResponse } from "@/lib/api";
import { clearSessionCookie } from "@/lib/auth/session";

export const POST = route(async () => {
  const res = NextResponse.json<ApiResponse<{ redirectTo: string }>>({
    success: true,
    data: { redirectTo: "/lms/login" },
    error: null,
  });
  clearSessionCookie(res);
  return res;
});
