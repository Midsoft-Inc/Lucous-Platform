import Image from "next/image";
import { BookOpen, Calculator, Code2, FlaskConical, Globe2, Languages, Palette, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = { title: string; category: string; src?: string; className?: string; priority?: boolean; /** Small icon-only tile for list rows. */ compact?: boolean };

const ICONS: [RegExp, LucideIcon][] = [
  [/math/i, Calculator],
  [/cod|program|computer/i, Code2],
  [/science|physics|chemistry|biology/i, FlaskConical],
  [/english|hindi|language/i, Languages],
  [/art|draw|design/i, Palette],
  [/social|geography|history/i, Globe2],
];

const TONES = [
  { bg: "from-[rgb(var(--tone1-a))] to-[rgb(var(--tone1-b))]", glow: "bg-[rgb(var(--tone1-g))]" },
  { bg: "from-[rgb(var(--tone2-a))] to-[rgb(var(--tone2-b))]", glow: "bg-[rgb(var(--tone2-g))]" },
  { bg: "from-[rgb(var(--tone3-a))] to-[rgb(var(--tone3-b))]", glow: "bg-[rgb(var(--tone3-g))]" },
];

function hash(text: string) {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** Course image, or an on-brand tile (orange, green or amber, chosen per course) when none is uploaded. */
/**
 * Cloudinary uploads are resized and compressed by Cloudinary's own CDN
 * (f_auto/q_auto) instead of our server's image optimiser, which timed out
 * fetching large originals when a page showed many thumbnails at once.
 */
function imageSource(src: string, compact?: boolean): { src: string; unoptimized?: boolean } {
  if (/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(src) && !src.includes("/upload/f_auto")) {
    return { src: src.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${compact ? 320 : 900}/`), unoptimized: true };
  }
  return { src };
}

export function CourseThumbnail({ title, category, src, className, priority, compact }: Props) {
  const Icon = ICONS.find(([re]) => re.test(category))?.[1] ?? BookOpen;
  const tone = TONES[hash(title) % TONES.length]!;
  return (
    <div className={cn("relative aspect-[16/10] overflow-hidden rounded-xl bg-surface-2", className)}>
      {src ? (
        <Image
          {...imageSource(src, compact)}
          alt={title}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 400px, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        <div aria-hidden className={cn("absolute inset-0 isolate overflow-hidden bg-gradient-to-br", tone.bg)}>
          <div className={cn("absolute -right-8 -top-10 size-40 rounded-full opacity-50 blur-2xl", tone.glow)} />
          <div className="absolute inset-0 opacity-[0.15] [background-image:radial-gradient(rgb(255_255_255)_1px,transparent_1px)] [background-size:16px_16px]" />
          <Icon className="absolute -bottom-6 -right-4 size-36 rotate-[-12deg] text-white/15 transition-transform duration-500 group-hover:rotate-0" strokeWidth={1.5} />
          {compact ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <Icon className="size-6 text-white" />
            </div>
          ) : (
          <div className="absolute inset-0 flex flex-col justify-between p-5">
            <span className="flex size-10 items-center justify-center rounded-xl bg-white/20 text-white ring-1 ring-white/30 backdrop-blur-sm">
              <Icon className="size-5" />
            </span>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">{category}</span>
              <p className="mt-1 line-clamp-2 text-lg font-bold leading-snug text-white">{title}</p>
            </div>
          </div>
          )}
        </div>
      )}
    </div>
  );
}
