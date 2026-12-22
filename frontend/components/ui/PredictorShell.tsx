"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { bodyFont } from "@/lib/fontsCustom";
import PageHeader from "./PageHeader";
import InfoBanner from "./InfoBanner";

interface PredictorShellProps {
  title: string;
  subtitle: string;
  bannerTitle?: string;
  bannerContent?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export default function PredictorShell({
  title,
  subtitle,
  bannerTitle,
  bannerContent,
  children,
  className,
}: PredictorShellProps) {
  const [saveFailed, setSaveFailed] = useState(false);
  useEffect(() => {
    const onFailure = () => setSaveFailed(true);
    const onStart = () => setSaveFailed(false);
    window.addEventListener("agrivision:save-failed", onFailure);
    window.addEventListener("agrivision:saving", onStart);
    return () => {
      window.removeEventListener("agrivision:save-failed", onFailure);
      window.removeEventListener("agrivision:saving", onStart);
    };
  }, []);
  return (
    <section
      className={cn(
        "mx-auto w-full max-w-lg px-4 py-6 sm:py-8",
        bodyFont.className,
        className,
      )}
    >
      <PageHeader title={title} subtitle={subtitle} />
      {bannerTitle && bannerContent && (
        <InfoBanner title={bannerTitle}>{bannerContent}</InfoBanner>
      )}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
        {saveFailed && <p role="alert">Could not save this result to history. Download the report to keep a copy.</p>}
        {children}
      </div>
    </section>
  );
}
