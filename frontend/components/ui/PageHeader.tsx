import { cn } from "@/lib/utils";
import { bodyFont, displayFont } from "@/lib/fontsCustom";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  className?: string;
}

export default function PageHeader({
  title,
  subtitle,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("mb-6 space-y-2", className)}>
      <h1
        className={cn(
          "text-2xl font-semibold tracking-tight text-foreground sm:text-3xl",
          displayFont.className,
        )}
      >
        {title}
      </h1>
      {subtitle && (
        <p className={cn("max-w-2xl text-base text-muted-foreground", bodyFont.className)}>
          {subtitle}
        </p>
      )}
    </header>
  );
}
