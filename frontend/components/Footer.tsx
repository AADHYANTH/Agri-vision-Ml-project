import React from "react";
import { bodyFont, displayFont } from "@/lib/fontsCustom";
import { cn } from "@/lib/utils";

const Footer = () => {
  return (
    <footer className={cn("border-t border-border bg-primary text-primary-foreground", bodyFont.className)}>
      <div className="container mx-auto px-4 py-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className={cn("text-xl font-semibold", displayFont.className)}>AgriVision</p>
            <p className="mt-1 text-sm text-primary-foreground/80">
              Ultimate Farmer Helper — crop, yield, price, and disease tools.
            </p>
          </div>
          <div className="text-sm text-primary-foreground/70 sm:text-right">
            <p>© {new Date().getFullYear()} AgriVision. All rights reserved.</p>
            <a href="/images/photo-credits.txt" className="mt-1 inline-block underline underline-offset-2">
              Photo credits
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
