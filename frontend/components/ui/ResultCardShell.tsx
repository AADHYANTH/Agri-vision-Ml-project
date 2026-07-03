"use client";

import { IoMdClose } from "react-icons/io";
import { cn } from "@/lib/utils";
import { bodyFont, displayFont } from "@/lib/fontsCustom";

interface ResultCardShellProps {
  title: string;
  highlight?: string;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export default function ResultCardShell({
  title,
  highlight,
  onClose,
  children,
  className,
}: ResultCardShellProps) {
  return (
    <div
      className={cn(
        "w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-xl sm:p-6",
        bodyFont.className,
        className,
      )}
      role="dialog"
      aria-labelledby="result-card-title"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2
            id="result-card-title"
            className={cn("text-lg font-semibold text-foreground sm:text-xl", displayFont.className)}
          >
            {title}
          </h2>
          {highlight && (
            <p className={cn("mt-2 break-words text-xl font-medium text-accent sm:text-2xl", displayFont.className)}>
              {highlight}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label="Close"
        >
          <IoMdClose className="h-5 w-5" />
        </button>
      </div>
      <div className="space-y-4 text-foreground">{children}</div>
    </div>
  );
}
