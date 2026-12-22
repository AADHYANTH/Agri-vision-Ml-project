"use client";

import { cn } from "@/lib/utils";
import { bodyFont } from "@/lib/fontsCustom";
import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AiOutlineClose, AiOutlineMenu } from "react-icons/ai";
import Image from "next/image";
import { Button } from "./ui/button";

const navItems = [
  { id: 1, text: "Home", url: "/predictors" },
  { id: 2, text: "Dashboard", url: "/dashboard" },
];

const Navbar = () => {
  const [nav, setNav] = useState(false);
  const pathname = usePathname();

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b border-primary/20 bg-primary text-primary-foreground shadow-sm",
        bodyFont.className,
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/predictors"
          className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
        >
          <Image
            src="/images/agrivision-logo.jpg"
            width={44}
            height={44}
            alt="AgriVision logo"
            className="rounded-lg"
            unoptimized
          />
          <span className="hidden font-display text-lg font-semibold sm:inline">AgriVision</span>
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const active = pathname === item.url || pathname.startsWith(`${item.url}/`);
            return (
              <li key={item.id}>
                <Link
                  href={item.url}
                  className={cn(
                    "rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-primary",
                    active
                      ? "bg-primary-foreground/15 underline decoration-accent decoration-2 underline-offset-4"
                      : "hover:bg-primary-foreground/10",
                  )}
                >
                  {item.text}
                </Link>
              </li>
            );
          })}
          <li>
            <Button
              asChild
              variant="secondary"
              size="sm"
              className="ml-2 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20"
            >
              <Link href="/">Back</Link>
            </Button>
          </li>
        </ul>

        <button
          type="button"
          onClick={() => setNav(!nav)}
          className="rounded-lg p-2 md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          aria-label={nav ? "Close menu" : "Open menu"}
        >
          {nav ? <AiOutlineClose size={22} /> : <AiOutlineMenu size={22} />}
        </button>
      </div>

      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-[min(280px,80vw)] border-r border-border bg-card p-6 shadow-xl transition-transform duration-300 md:hidden",
          nav ? "translate-x-0" : "-translate-x-full",
        )}
        aria-hidden={!nav}
      >
        <div className="mb-8 flex items-center justify-between">
          <span className="font-display text-xl font-semibold text-primary">AgriVision</span>
          <button
            type="button"
            onClick={() => setNav(false)}
            className="rounded-lg p-1 text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Close menu"
          >
            <AiOutlineClose size={20} />
          </button>
        </div>
        <ul className="space-y-1">
          {navItems.map((item) => (
            <li key={item.id}>
              <Link
                href={item.url}
                onClick={() => setNav(false)}
                className="block rounded-lg px-4 py-3 text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {item.text}
              </Link>
            </li>
          ))}
          <li className="pt-4">
            <Button asChild variant="default" className="w-full">
              <Link href="/">Back</Link>
            </Button>
          </li>
        </ul>
      </div>

      {nav && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-loam/40 md:hidden"
          aria-label="Close menu overlay"
          onClick={() => setNav(false)}
        />
      )}
    </header>
  );
};

export default Navbar;
