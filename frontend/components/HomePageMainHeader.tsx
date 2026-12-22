import Link from "next/link";
import { Button } from "@/components/ui/button";
import { bodyFont, displayFont } from "@/lib/fontsCustom";
import { cn } from "@/lib/utils";

export default function HomePageMainHeader() {
  return (
    <div
      className={cn(
        "flex flex-col items-center px-4 py-8 text-center sm:items-start sm:px-6 sm:text-left",
        bodyFont.className,
      )}
    >
      <p className="text-sm font-semibold uppercase tracking-widest text-secondary">
        Ultimate Farmer Helper
      </p>
      <h1
        className={cn(
          "mt-2 text-4xl font-semibold leading-tight text-foreground sm:text-5xl",
          displayFont.className,
        )}
      >
        AgriVision
      </h1>
      <p className="mt-4 max-w-lg text-base text-muted-foreground sm:text-lg">
        Four simple tools to help you choose crops, estimate yield, check market
        prices, and spot plant disease.
      </p>
      <Button asChild size="lg" className="mt-6">
        <Link href="/predictors">Get started</Link>
      </Button>
    </div>
  );
}
