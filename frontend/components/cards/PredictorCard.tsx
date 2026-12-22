import Image from "next/image";
import { bodyFont, displayFont } from "@/lib/fontsCustom";
import { cn } from "@/lib/utils";
import Link from "next/link";
import type { PredictorToolCard } from "@/constants/predictorTools";

const PredictorCard = ({ data }: { data: PredictorToolCard }) => {
  return (
    <Link
      href={`/predictors/${data.predictorUrl}`}
      aria-label={data.title}
      className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <article
        className={cn(
          "flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-shadow motion-safe:group-hover:shadow-md",
          bodyFont.className,
        )}
      >
        <div className="relative h-36 w-full shrink-0 overflow-hidden sm:h-40">
          <Image
            className="object-cover motion-safe:group-hover:scale-[1.02]"
            alt=""
            src={data.imageUrl}
            fill
            unoptimized
          />
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className={cn("text-base font-semibold text-foreground", displayFont.className)}>
            {data.title}
          </h3>
          <p className="mt-1 flex-1 text-sm text-muted-foreground line-clamp-2">
            {data.description}
          </p>
          <p className="mt-3 flex h-10 w-full items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
            Open
          </p>
        </div>
      </article>
    </Link>
  );
};

export default PredictorCard;
