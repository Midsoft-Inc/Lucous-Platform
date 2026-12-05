"use client";

import * as React from "react";
import { ThemeProvider } from "next-themes";
import { MotionConfig } from "framer-motion";
import { CircleCheck, CircleX, Info, LoaderCircle, TriangleAlert } from "lucide-react";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <MotionConfig reducedMotion="user">
        <TooltipProvider>
          {children}
          {/* One toast system for the whole app. Desktop: top-right, just under
              the 64px header. Phones: full width under the header, clear of the
              bottom action bars (course price bar, player controls). */}
          <Toaster
            position="top-right"
            offset={{ top: 76, right: 20 }}
            mobileOffset={{ top: 72, left: 12, right: 12 }}
            visibleToasts={3}
            gap={10}
            closeButton
            icons={{
              success: <CircleCheck className="size-5 text-success" aria-hidden />,
              error: <CircleX className="size-5 text-danger" aria-hidden />,
              warning: <TriangleAlert className="size-5 text-warning" aria-hidden />,
              info: <Info className="size-5 text-primary" aria-hidden />,
              loading: <LoaderCircle className="size-5 animate-spin text-muted" aria-hidden />,
            }}
            toastOptions={{
              classNames: {
                toast:
                  "!items-start !gap-3 !rounded-xl !border !border-border !bg-surface !py-3.5 !pl-4 !pr-9 !text-text !shadow-pop !font-sans",
                title: "!text-sm !font-semibold !leading-snug",
                description: "!mt-0.5 !text-[13px] !leading-snug !text-muted",
                icon: "!mt-px !size-5",
                success: "!border-l-4 !border-l-success",
                error: "!border-l-4 !border-l-danger",
                warning: "!border-l-4 !border-l-warning",
                info: "!border-l-4 !border-l-primary",
                closeButton: "!left-auto !right-1.5 !top-1.5 !translate-x-0 !translate-y-0 !border-border !bg-surface !text-muted hover:!text-text",
                actionButton: "!rounded-lg !bg-primary !text-white",
              },
            }}
          />
        </TooltipProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
