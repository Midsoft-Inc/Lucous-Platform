export type NoteView = {
  id: string;
  lessonId: string;
  text: string;
  videoTime: number | null;
  color: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
};

export function noteToView(n: {
  _id: unknown;
  lesson: unknown;
  text: string;
  videoTime?: number | null;
  color?: string | null;
  pinned?: boolean | null;
  createdAt: Date;
  updatedAt: Date;
}): NoteView {
  return {
    id: String(n._id),
    lessonId: String(n.lesson),
    text: n.text,
    videoTime: n.videoTime ?? null,
    color: n.color ?? "violet",
    pinned: Boolean(n.pinned),
    createdAt: n.createdAt.toISOString(),
    updatedAt: n.updatedAt.toISOString(),
  };
}

/** Sticky-note colours (background / border / text) — shared by the player and the Notes page. */
export const NOTE_STYLES: Record<string, string> = {
  violet: "bg-[#F3EEFF] border-[#DDD0FE] text-[#3B1D78] dark:bg-[#2A1E4F] dark:border-[#4B3A85] dark:text-[#E9E1FF]",
  yellow: "bg-[#FEF9C3] border-[#FDE68A] text-[#713F12] dark:bg-[#3A3412] dark:border-[#5C5118] dark:text-[#FEF3C7]",
  green: "bg-[#DCFCE7] border-[#BBF7D0] text-[#14532D] dark:bg-[#12301F] dark:border-[#1E4D33] dark:text-[#DCFCE7]",
  blue: "bg-[#E0F2FE] border-[#BAE6FD] text-[#0C4A6E] dark:bg-[#0F2A3D] dark:border-[#1B4560] dark:text-[#E0F2FE]",
  pink: "bg-[#FCE7F3] border-[#FBCFE8] text-[#831843] dark:bg-[#3A1229] dark:border-[#5E1E42] dark:text-[#FCE7F3]",
};

export function formatVideoTime(t: number) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
