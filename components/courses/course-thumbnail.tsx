import Image from "next/image";
import { cn } from "@/lib/utils";

type Props = { title: string; category: string; src?: string; className?: string; priority?: boolean };

/** Course image, or an on-brand gradient tile when no thumbnail has been uploaded. */
export function CourseThumbnail({ title, category, src, className, priority }: Props) {
  return (
    <div className={cn("relative aspect-[16/10] overflow-hidden rounded-xl bg-surface-2", className)}>
      {src ? (
        <Image src={src} alt={title} fill priority={priority} sizes="(min-width: 1024px) 400px, 100vw" className="object-cover" />
      ) : (
        <div aria-hidden className="absolute inset-0 isolate overflow-hidden bg-gradient-to-br from-[#5B21B6] to-[#8B5CF6]">
          <div className="absolute -left-10 -top-10 size-48 rounded-full bg-[#6D28D9] opacity-60 blur-3xl" />
          <div className="absolute -bottom-12 right-0 size-52 rounded-full bg-[#C084FC] opacity-60 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 size-32 rounded-full bg-[#8B5CF6] opacity-60 blur-3xl" />
          <div className="absolute inset-0 flex items-end p-5">
            <span className="text-2xl font-bold leading-none tracking-tight text-white drop-shadow-sm">{category}</span>
          </div>
        </div>
      )}
    </div>
  );
}
