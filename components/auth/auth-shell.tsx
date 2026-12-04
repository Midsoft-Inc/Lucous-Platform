import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { GlowBlobs } from "@/components/ui/glow-blobs";

type AuthShellProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
};

/** Centered card layout shared by login, password reset and password change. */
export function AuthShell({ title, description, children }: AuthShellProps) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden grain">
      <GlowBlobs />
      <header className="flex h-16 items-center justify-between px-4 sm:px-8">
        <Logo />
        <ThemeToggle />
      </header>
      <main id="main" className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <h1 className="font-serif text-4xl leading-tight tracking-tight sm:text-5xl">{title}</h1>
            {description && <p className="mt-3 text-muted">{description}</p>}
          </div>
          <div className="rounded-3xl border border-border bg-surface/90 p-6 shadow-lift backdrop-blur sm:p-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
