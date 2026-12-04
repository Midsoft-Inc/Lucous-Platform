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
import { SchoolsMenu } from "./schools-menu";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/courses", label: "Courses" },
  { href: "/schools", label: "Lucous for Schools", menu: true },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [schoolsOpen, setSchoolsOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    setOpen(false);
    setSchoolsOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!schoolsOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSchoolsOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [schoolsOpen]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const openSchools = () => {
    clearTimeout(closeTimer.current);
    setSchoolsOpen(true);
  };
  const closeSchoolsSoon = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setSchoolsOpen(false), 150);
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
        scrolled || open || schoolsOpen ? "border-border bg-surface/90 shadow-[0_1px_12px_rgb(28_25_23/0.06)] backdrop-blur-xl" : "border-transparent bg-transparent",
      )}
      onMouseLeave={closeSchoolsSoon}
    >
      <Container className="flex h-16 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-5">
          <Logo />
          <form role="search" onSubmit={onSearch} className="relative hidden xl:block">
            <label htmlFor="site-search" className="sr-only">
              Search courses
            </label>
            <input
              id="site-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="What do you want to learn?"
              className="h-10 w-64 rounded-full border border-border bg-surface pl-3.5 pr-11 text-[13px] outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20"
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
        <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
          {LINKS.map((l) => {
            const active = isActive(l.href);
            if (l.menu) {
              return (
                <button
                  key={l.href}
                  type="button"
                  onMouseEnter={openSchools}
                  onClick={() => setSchoolsOpen((o) => !o)}
                  aria-expanded={schoolsOpen}
                  aria-controls="schools-menu"
                  className={cn(
                    "relative inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active || schoolsOpen ? "text-text" : "text-muted hover:text-text",
                  )}
                >
                  {l.label}
                  <ChevronDown className={cn("size-3.5 transition-transform duration-200", schoolsOpen && "rotate-180")} aria-hidden />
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
                onMouseEnter={closeSchoolsSoon}
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active ? "text-text" : "text-muted hover:text-text",
                )}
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
        <div className="flex items-center gap-2">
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
        {schoolsOpen && (
          <motion.div
            id="schools-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onMouseEnter={openSchools}
            className="absolute inset-x-0 top-full hidden border-b border-border bg-surface shadow-pop lg:block"
          >
            <SchoolsMenu onNavigate={() => setSchoolsOpen(false)} />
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
                  {l.menu && <School className="size-4 text-primary" aria-hidden />}
                  {l.label}
                </Link>
              ))}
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
