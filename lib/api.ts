import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodTypeAny, type output } from "zod";
import { connectDB } from "@/lib/db";
import { PUBLIC_TAGS } from "@/lib/queries/public";

/** Consistent API envelope used by every route: { success, data, error }. */
export type ApiResponse<T> =
  | { success: true; data: T; error: null }
  | { success: false; data: null; error: { message: string; code: string; details?: unknown } };

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = "ERROR",
    public details?: unknown,
  ) {
    super(message);
  }
}

export const Errors = {
  badRequest: (msg = "Invalid request", details?: unknown) => new ApiError(400, msg, "BAD_REQUEST", details),
  unauthorized: (msg = "Please sign in to continue") => new ApiError(401, msg, "UNAUTHORIZED"),
  forbidden: (msg = "You do not have access to this resource") => new ApiError(403, msg, "FORBIDDEN"),
  notFound: (msg = "Not found") => new ApiError(404, msg, "NOT_FOUND"),
  conflict: (msg = "Conflict") => new ApiError(409, msg, "CONFLICT"),
  tooMany: (msg = "Too many requests. Please try again shortly.", retryAfter?: number) =>
    new ApiError(429, msg, "RATE_LIMITED", retryAfter ? { retryAfter } : undefined),
};

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json<ApiResponse<T>>({ success: true, data, error: null }, init);
}

export function fail(status: number, message: string, code = "ERROR", details?: unknown) {
  return NextResponse.json<ApiResponse<never>>(
    { success: false, data: null, error: { message, code, details } },
    { status },
  );
}

type RouteContext<P> = { params: Promise<P> };
type Handler<P> = (req: NextRequest, ctx: { params: P }) => Promise<Response>;

/**
 * Wraps a route handler: connects to MongoDB, resolves params and converts
 * thrown ApiError / ZodError / unknown errors into the standard envelope.
 */
export function route<P = Record<string, string>>(handler: Handler<P>) {
  return async (req: NextRequest, ctx: RouteContext<P>) => {
    try {
      await connectDB();
      const params = ctx?.params ? await ctx.params : ({} as P);
      const res = await handler(req, { params });
      // Teacher/admin writes can change courses or site settings shown on the
      // public website: drop those cached entries so visitors see it at once.
      if (req.method !== "GET" && res.ok && /^\/api\/(teacher|admin)\//.test(req.nextUrl.pathname)) {
        revalidateTag(PUBLIC_TAGS.courses);
        if (req.nextUrl.pathname.startsWith("/api/admin/settings")) revalidateTag(PUBLIC_TAGS.settings);
      }
      return res;
    } catch (err) {
      if (err instanceof ApiError) {
        const res = fail(err.status, err.message, err.code, err.details);
        const retryAfter = (err.details as { retryAfter?: number } | undefined)?.retryAfter;
        if (retryAfter) res.headers.set("Retry-After", String(retryAfter));
        return res;
      }
      if (err instanceof ZodError) {
        return fail(400, err.issues[0]?.message ?? "Invalid input", "VALIDATION_ERROR", err.flatten());
      }
      console.error("[lucous:api]", req.method, req.nextUrl.pathname, err);
      return fail(500, "Something went wrong. Please try again.", "INTERNAL_ERROR");
    }
  };
}

/** Parse and validate a JSON body with Zod. */
export async function parseBody<S extends ZodTypeAny>(req: Request, schema: S): Promise<output<S>> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw Errors.badRequest("Request body must be valid JSON");
  }
  return schema.parse(json);
}

/** Parse and validate URL search params with Zod. */
export function parseQuery<S extends ZodTypeAny>(req: NextRequest, schema: S): output<S> {
  return schema.parse(Object.fromEntries(req.nextUrl.searchParams.entries()));
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}
