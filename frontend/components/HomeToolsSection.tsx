import { cn } from "@/lib/utils";
import { bodyFont, displayFont } from "@/lib/fontsCustom";
import { PREDICTOR_TOOLS } from "@/constants/predictorTools";
import PredictorCard from "./cards/PredictorCard";
import PageHeader from "./ui/PageHeader";

export default function HomeToolsSection() {
  return (
    <section className={cn("py-12 sm:py-16", bodyFont.className)}>
      <div className="container mx-auto px-4">
        <PageHeader
          title="Tools for your farm"
          subtitle="Each tool uses your own inputs — soil numbers, location, season, or a photo."
          className="text-center sm:mx-auto sm:max-w-2xl"
        />
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PREDICTOR_TOOLS.map((item) => (
            <PredictorCard key={item.predictorUrl} data={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
