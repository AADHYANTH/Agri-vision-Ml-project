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
        {children}
      </div>
    </section>
  );
}
