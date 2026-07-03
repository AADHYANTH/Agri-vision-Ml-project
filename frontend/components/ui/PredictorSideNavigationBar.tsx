"use client";

import { bodyFont } from "@/lib/fontsCustom";
import React, { useState } from "react";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";
import { PredictorNavList } from "@/constants/predictorNav";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const PredictorSideNavigationBar = () => {
  const [isOpen, setIsOpen] = useState(true);
  const pathname = usePathname();

  if (pathname === "/predictors") return null;

  return (
  <>
    <aside
      className={cn(
        "hidden h-[calc(100dvh-4rem)] shrink-0 border-r border-border bg-primary text-primary-foreground transition-all duration-300 md:block",
        isOpen ? "w-56" : "w-16",
        bodyFont.className,
      )}
    >
      <div className="flex h-full flex-col">
        <div className="flex justify-end p-2">
          <button
            type="button"
            className="rounded-lg border border-primary-foreground/20 p-2 hover:bg-primary-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? "Collapse navigation" : "Expand navigation"}
          >
            {isOpen ? <FaArrowLeft /> : <FaArrowRight />}
          </button>
        </div>

        {isOpen && (
          <p className="px-4 pb-2 text-xs font-semibold uppercase tracking-wider text-primary-foreground/70">
            Tools
          </p>
        )}

        <nav className="flex flex-1 flex-col gap-1 px-2">
          {PredictorNavList.map((data, index) => {
            const active = pathname.includes(data.url);
            return (
              <Link
                key={index}
                href={data.url}
                title={data.name}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  active
                    ? "bg-primary-foreground/15 font-medium"
                    : "hover:bg-primary-foreground/10",
                  !isOpen && "justify-center px-2",
                )}
              >
                <span className="shrink-0 text-lg">{data.icon}</span>
                {isOpen && <span className="truncate">{data.name}</span>}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>

    <nav
      className={cn(
        "fixed bottom-0 left-0 right-0 z-40 flex border-t border-border bg-card md:hidden",
        bodyFont.className,
      )}
      aria-label="Predictor tools"
    >
      {PredictorNavList.map((data, index) => {
        const active = pathname.includes(data.url);
        return (
          <Link
            key={index}
            href={data.url}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              active ? "text-primary" : "text-muted-foreground",
            )}
          >
            <span className="text-lg">{data.icon}</span>
            <span className="max-w-[4.5rem] truncate text-center leading-tight">
              {data.name.split(" ").slice(0, 2).join(" ")}
            </span>
          </Link>
        );
      })}
    </nav>
  </>
  );
};

export default PredictorSideNavigationBar;
