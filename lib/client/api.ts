/** Browser-side fetch helper that unwraps the { success, data, error } envelope. */
export class ClientApiError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number,
    public details?: unknown,
  ) {
    super(message);
  }
}

export async function api<T>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(url, {
      credentials: "same-origin",
      ...rest,
      headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
  } catch {
    throw new ClientApiError("Network error. Check your connection and try again.", "NETWORK_ERROR", 0);
  }

  let payload: { success: boolean; data: T; error: { message: string; code: string; details?: unknown } | null };
  try {
    payload = await res.json();
  } catch {
    throw new ClientApiError("Unexpected response from the server.", "BAD_RESPONSE", res.status);
  }

  if (!res.ok || !payload.success) {
    const err = payload.error ?? { message: "Something went wrong", code: "ERROR" };
    if (err.code === "PASSWORD_CHANGE_REQUIRED" && typeof window !== "undefined") {
      window.location.href = "/lms/change-password";
    }
    throw new ClientApiError(err.message, err.code, res.status, err.details);
  }
  const method = (rest.method ?? "GET").toUpperCase();
  if (method !== "GET" && typeof window !== "undefined" && !QUIET_SAVES.test(url)) window.dispatchEvent(new Event("lucous:mutated"));
  return payload.data;
}

/** Frequent background saves that shouldn't refresh the screen (game state, video progress, XP rewards). */
const QUIET_SAVES = /^\/api\/student\/(play\/|progress|games\/score)/;
