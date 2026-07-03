"use client";

import React, { Suspense } from "react";
import { PREDICTOR_TOOLS } from "@/constants/predictorTools";
import PageHeader from "./ui/PageHeader";
import { bodyFont } from "@/lib/fontsCustom";
import { cn } from "@/lib/utils";

const PredictorCard = React.lazy(() => import("./cards/PredictorCard"));

const CardsDisplay = () => {
  return (
    <section className={cn("px-4 py-6 sm:px-6", bodyFont.className)}>
      <PageHeader
        title="What do you need help with today?"
        subtitle="Pick a tool below. Past results are saved in your dashboard."
      />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {PREDICTOR_TOOLS.map((item) => (
          <Suspense
            key={item.predictorUrl}
            fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" />}
          >
            <PredictorCard data={item} />
          </Suspense>
        ))}
      </div>
    </section>
  );
};

export default CardsDisplay;
