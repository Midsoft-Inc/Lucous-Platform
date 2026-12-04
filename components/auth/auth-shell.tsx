import { BarChart3, Gamepad2, HeartHandshake, PlayCircle } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";

type AuthShellProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
};

const POINTS = [
  { icon: PlayCircle, text: "Short videos and hands-on simulations" },
  { icon: Gamepad2, text: "Games that turn practice into play" },
  { icon: BarChart3, text: "Progress, scores and weak topics" },
  { icon: HeartHandshake, text: "Parents follow every step" },
];

/** Split layout shared by login, password reset and password change. */
export function AuthShell({ title, description, children }: AuthShellProps) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Brand panel */}
      <aside className="relative isolate hidden overflow-hidden bg-[#1C1917] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div aria-hidden className="absolute -left-32 -top-32 -z-10 size-[28rem] rounded-full bg-[#EA580C] opacity-40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-40 -right-24 -z-10 size-[26rem] rounded-full bg-[#16A34A] opacity-30 blur-3xl" />
        <div aria-hidden className="absolute inset-0 -z-10 opacity-[0.06] [background-image:radial-gradient(rgb(255_255_255)_1px,transparent_1px)] [background-size:22px_22px]" />
        <Logo className="text-white" />
        <div className="max-w-md animate-fade-up">
          <p lang="hi" className="font-hindi text-4xl font-extrabold leading-[1.3] xl:text-5xl">
            खेलेगा इंडिया, <span className="text-[#FB923C]">तो सीखेगा</span> <span className="text-[#4ADE80]">इंडिया</span>
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-white/70">One place for videos, simulations, games, quizzes and worksheets.</p>
          <ul className="mt-8 flex flex-col gap-3.5">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-white/85">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
                  <Icon className="size-4 text-[#FDBA74]" aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/50">© {new Date().getFullYear()} Lucous · Made in India</p>
      </aside>

      {/* Form */}
      <div className="flex min-h-dvh flex-col">
        <header className="flex h-16 items-center justify-between px-5 sm:px-8">
          <Logo className="lg:invisible" />
          <ThemeToggle />
        </header>
        <main id="main" className="flex flex-1 items-center justify-center px-5 pb-12 pt-4">
          <div className="w-full max-w-[400px] animate-pop-in">
            <div className="mb-7">
              <h1 className="text-[1.75rem] font-bold leading-tight tracking-[-0.02em]">{title}</h1>
              {description && <p className="mt-2 text-[15px] text-muted">{description}</p>}
            </div>
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-pop sm:p-7">{children}</div>
          </div>
        </main>
      </div>
    </div>
  );
}
