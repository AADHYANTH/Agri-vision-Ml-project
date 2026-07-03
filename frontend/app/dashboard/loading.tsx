import { bodyFont } from "@/lib/fontsCustom";
import { cn } from "@/lib/utils";

export default function DashboardLoading() {
  return (
    <section className={cn("mx-auto max-w-3xl space-y-4", bodyFont.className)}>
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="h-32 animate-pulse rounded-2xl bg-muted" />
      ))}
    </section>
  );
}
