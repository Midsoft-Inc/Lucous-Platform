"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  FileQuestion,
  Gamepad2,
  GraduationCap,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircleQuestion,
  ScrollText,
  Settings,
  StickyNote,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { toast } from "@/lib/client/toast";
import type { SessionUser } from "@/lib/auth/session";
import { api } from "@/lib/client/api";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PageTransition } from "@/components/ui/motion";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };

/** Top-navigation menu per role. The first item is the role's home. */
export const NAV: Record<SessionUser["role"], NavItem[]> = {
  ADMIN: [
    { href: "/lms/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/lms/admin/users", label: "Users", icon: Users },
    { href: "/lms/admin/courses", label: "Courses", icon: BookOpen },
    { href: "/lms/admin/enrollments", label: "Enrollments", icon: GraduationCap },
    { href: "/lms/admin/payments", label: "Payments", icon: CreditCard },
    { href: "/lms/admin/inquiries", label: "Inquiries", icon: Inbox },
    { href: "/lms/admin/submissions", label: "Submissions", icon: ClipboardList },
    { href: "/lms/admin/settings", label: "Settings", icon: Settings },
    { href: "/lms/admin/audit", label: "Audit log", icon: ScrollText },
  ],
  TEACHER: [
    { href: "/lms/teacher", label: "Dashboard", icon: LayoutDashboard },
    { href: "/lms/teacher/courses", label: "Courses", icon: BookOpen },
    { href: "/lms/teacher/tests", label: "Tests", icon: FileQuestion },
    { href: "/lms/teacher/students", label: "Students", icon: Users },
    { href: "/lms/teacher/grading", label: "Grading", icon: ClipboardCheck },
    { href: "/lms/teacher/questions", label: "Questions", icon: MessageCircleQuestion },
    { href: "/lms/teacher/calendar", label: "Calendar", icon: CalendarDays },
    { href: "/lms/teacher/analytics", label: "Analytics", icon: BarChart3 },
  ],
  STUDENT: [
    { href: "/lms/student", label: "Home", icon: LayoutDashboard },
    { href: "/lms/student/courses", label: "My courses", icon: BookOpen },
    { href: "/lms/student/play", label: "Play Zone", icon: Gamepad2 },
    { href: "/lms/student/assignments", label: "Assignments", icon: ClipboardList },
    { href: "/lms/student/tests", label: "Tests", icon: FileQuestion },
    { href: "/lms/student/performance", label: "Progress", icon: BarChart3 },
    { href: "/lms/student/certificates", label: "Certificates", icon: Award },
  ],
  PARENT: [{ href: "/lms/parent", label: "My Children", icon: Users }],
};

const ROLE_LABEL: Record<SessionUser["role"], string> = {
  ADMIN: "Admin",
  TEACHER: "Teacher",
  STUDENT: "Student",
  PARENT: "Parent",
};

export function DashboardShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const items = NAV[user.role];
  const home = items[0]!.href;

  useEffect(() => setMobileOpen(false), [pathname]);

  const isActive = (href: string) => (href === home ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-xl supports-[backdrop-filter]:bg-surface/80">
        <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center gap-3 px-4 sm:px-6">
          <Logo href={home} className="shrink-0" />
          {user.role !== "STUDENT" && (
            <span className="hidden shrink-0 rounded-md border border-primary/20 bg-primary-soft px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-primary sm:inline">
              {ROLE_LABEL[user.role]}
            </span>
          )}

          <nav aria-label="Main" className="ml-6 hidden h-full min-w-0 flex-1 items-center gap-0.5 overflow-x-auto scrollbar-thin lg:flex">
            {items.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative inline-flex h-full shrink-0 items-center gap-2 px-3 text-[13px] font-medium transition-colors",
                    active ? "text-primary" : "text-muted hover:text-text",
                  )}
                >
                  <Icon className="size-4" />
                  {label}
                  {active && (
                    <motion.span
                      layoutId="lms-nav-indicator"
                      className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary"
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1">
            <ThemeToggle />
            <UserMenu user={user} />
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="lms-mobile-nav"
            >
              {mobileOpen ? <X /> : <Menu />}
            </Button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              id="lms-mobile-nav"
              aria-label="Main"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-border lg:hidden"
            >
              <div className="mx-auto grid max-w-[1280px] grid-cols-2 gap-2 p-4 sm:grid-cols-3">
                {items.map(({ href, label, icon: Icon }) => {
                  const active = isActive(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors",
                        active ? "border-primary bg-primary-soft text-primary" : "border-border bg-surface hover:bg-surface-2",
                      )}
                    >
                      <Icon className="size-4" /> {label}
                    </Link>
                  );
                })}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main id="main" className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:py-8">
        <PageTransition key={pathname}>{children}</PageTransition>
      </main>
    </div>
  );
}

function UserMenu({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
    } catch {
      toast.error("Couldn't reach the server, signing you out locally.");
    }
    router.replace("/lms/login");
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex items-center gap-2 rounded-xl border border-border bg-surface py-1 pl-1 pr-1 transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 sm:pr-3"
          aria-label="Account menu"
        >
          <Avatar name={user.name} src={user.avatarUrl} size="sm" />
          <span className="hidden max-w-[120px] truncate text-sm font-medium sm:inline">{user.name.split(" ")[0]}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <span className="block text-sm font-semibold text-text">{user.name}</span>
          <span className="block truncate">{user.email ?? user.username}</span>
          {user.learnerId && (
            <span className="mt-1 block text-[11px]">
              Learner ID: <span className="font-mono">{user.learnerId}</span>
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {user.role === "STUDENT" && (
          <>
            <DropdownMenuItem asChild>
              <Link href="/lms/student/account">
                <UserRound /> My account
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/lms/student/notes">
                <StickyNote /> My notes
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/lms/student/calendar">
                <CalendarDays /> Calendar
              </Link>
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuItem asChild>
          <Link href="/lms/change-password">
            <KeyRound /> Change password
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive disabled={signingOut} onSelect={() => void signOut()}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
