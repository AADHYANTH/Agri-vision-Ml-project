import { cn } from "@/lib/utils";
import { bodyFont } from "@/lib/fontsCustom";

interface InfoBannerProps {
  title: string;
  children: React.ReactNode;
  className?: string;
}

export default function InfoBanner({ title, children, className }: InfoBannerProps) {
  return (
    <div
      className={cn(
        "mb-6 rounded-xl border border-secondary/30 bg-secondary/10 p-4 text-sm text-foreground",
        bodyFont.className,
        className,
      )}
    >
      <p className="font-semibold text-secondary">{title}</p>
      <div className="mt-1 text-muted-foreground">{children}</div>
    </div>
  );
}
