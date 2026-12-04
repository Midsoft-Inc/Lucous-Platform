/**
 * Extracts an 11-character YouTube video id from any common URL format:
 * watch?v=, youtu.be/, /shorts/, /embed/, /live/, /v/, youtube-nocookie.com, m. and music. hosts,
 * or a bare id. Returns null when no valid id is found.
 */
export function extractYouTubeId(input: string): string | null {
  const value = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, "");
  const valid = (id: string | null | undefined) => (id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null);

  if (host === "youtu.be") return valid(url.pathname.split("/")[1]);
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const v = valid(url.searchParams.get("v"));
    if (v) return v;
    const m = /^\/(?:shorts|embed|live|v|e)\/([A-Za-z0-9_-]{11})/.exec(url.pathname);
    return valid(m?.[1]);
  }
  return null;
}
