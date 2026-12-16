"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown, Menu, School, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/misc";
import { GradesMenu, type GradeGroup } from "./grades-menu";
import { SchoolsMenu } from "./schools-menu";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/courses", label: "Gamified Courses", menu: "courses" as const },
  { href: "/schools", label: "Lucous for Schools", menu: "schools" as const },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({ grades }: { grades: GradeGroup[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState<"courses" | "schools" | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    setOpen(false);
    setMenu(null);
  }, [pathname]);
  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const openMenu = (m: "courses" | "schools") => {
    clearTimeout(closeTimer.current);
    setMenu(m);
  };
  const closeMenuSoon = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMenu(null), 150);
  };
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/courses?q=${encodeURIComponent(q)}` : "/courses");
  };

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300",
        scrolled || open || menu ? "border-border bg-surface/90 shadow-[0_1px_12px_rgb(28_25_23/0.06)] backdrop-blur-xl" : "border-transparent bg-transparent",
      )}
      onMouseLeave={closeMenuSoon}
    >
      <Container className="flex h-16 items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-5">
          <Logo />
          {/* The search box shrinks to fit whatever space the menu leaves. */}
          <form role="search" onSubmit={onSearch} className="relative hidden min-w-0 max-w-64 flex-1 xl:block">
            <label htmlFor="site-search" className="sr-only">
              Search courses
            </label>
            <input
              id="site-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className="h-10 w-full rounded-full border border-border bg-surface pl-3.5 pr-11 text-[13px] outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-1 top-1 flex size-8 items-center justify-center rounded-full bg-primary text-white transition-colors hover:bg-primary/90"
            >
              <Search className="size-4" aria-hidden />
            </button>
          </form>
        </div>
        <nav aria-label="Primary" className="hidden shrink-0 items-center gap-0.5 lg:flex">
          {LINKS.map((l) => {
            const active = isActive(l.href);
            const m = l.menu;
            if (m) {
              return (
                <button
                  key={l.href}
                  type="button"
                  onMouseEnter={() => openMenu(m)}
                  onClick={() => setMenu((o) => (o === m ? null : m))}
                  aria-expanded={menu === m}
                  aria-controls={`${m}-menu`}
                  className={cn(
                    "relative inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active || menu === m ? "text-text" : "text-muted hover:text-text",
                  )}
                >
                  {l.label}
                  <ChevronDown className={cn("size-3.5 transition-transform duration-200", menu === m && "rotate-180")} aria-hidden />
                  {active && (
                    <motion.span
                      layoutId="site-nav-indicator"
                      className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-primary"
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    />
                  )}
                </button>
              );
            }
            return (
              <Link
                onMouseEnter={closeMenuSoon}
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn("relative whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors", active ? "text-text" : "text-muted hover:text-text")}
              >
                {l.label}
                {active && (
                  <motion.span
                    layoutId="site-nav-indicator"
                    className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link href="/lms/login">Sign in</Link>
          </Button>
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/courses">
              Get started <ArrowRight />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </Container>

      <AnimatePresence>
        {menu && (
          <motion.div
            key={menu}
            id={`${menu}-menu`}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onMouseEnter={() => openMenu(menu)}
            className="absolute inset-x-0 top-full hidden border-b border-border bg-surface shadow-pop lg:block"
          >
            {menu === "schools" ? <SchoolsMenu onNavigate={() => setMenu(null)} /> : <GradesMenu grades={grades} onNavigate={() => setMenu(null)} />}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-nav"
            aria-label="Mobile"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-border lg:hidden"
          >
            <Container className="flex flex-col gap-1 py-4">
              {LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn("flex items-center gap-2 rounded-lg px-3 py-2.5 text-[15px] font-medium", isActive(l.href) ? "bg-primary-soft text-primary" : "hover:bg-text/5")}
                >
                  {l.menu === "schools" && <School className="size-4 text-primary" aria-hidden />}
                  {l.label}
                </Link>
              ))}
              <p className="mt-3 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">Courses by grade</p>
              <div className="grid grid-cols-5 gap-2 px-1">
                {grades.map((g) => (
                  <Link
                    key={g.grade}
                    href={`/courses?grade=${g.grade}`}
                    className="flex h-10 items-center justify-center rounded-lg border border-border text-sm font-semibold hover:border-primary hover:text-primary"
                    aria-label={`Grade ${g.grade} courses`}
                  >
                    {g.grade}
                  </Link>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button asChild variant="secondary">
                  <Link href="/lms/login">Sign in</Link>
                </Button>
                <Button asChild>
                  <Link href="/courses">Get started</Link>
                </Button>
              </div>
            </Container>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
