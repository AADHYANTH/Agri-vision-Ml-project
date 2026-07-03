"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { bodyFont, displayFont, monoFont } from "@/lib/fontsCustom";
import type { PredictionRecord, PredictionType } from "@/lib/predictions";
import { reportFromPredictionRecord } from "@/lib/pdfReport";
import DownloadPdfReportButton from "@/components/DownloadPdfReportButton";
import {
  CircularProgressbar,
  buildStyles,
} from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";

const TYPE_LABELS: Record<PredictionType, string> = {
  RECOMMENDATION: "Crop recommendation",
  YIELD: "Yield estimate",
  PRICE: "Market price",
  DISEASE: "Disease check",
};

const TYPE_STRIPE: Record<PredictionType, string> = {
  RECOMMENDATION: "border-l-brand-paddy",
  YIELD: "border-l-brand-skywell",
  PRICE: "border-l-brand-harvest",
  DISEASE: "border-l-brand-clay",
};

function formatInputs(values: unknown): string {
  if (!values || typeof values !== "object") return "—";
  const entries = Object.entries(values as Record<string, unknown>);
  if (entries.length === 0) return "—";
  return entries
    .slice(0, 4)
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join(" · ");
}

function formatResult(record: PredictionRecord): string {
  const result = record.result as Record<string, unknown> | null;
  if (!result) return "—";

  if (record.type === "DISEASE" && typeof result.prediction === "string") {
    return result.prediction;
  }
  if (record.type === "YIELD" && Array.isArray(result.prediction)) {
    return `${result.prediction[0]} tonnes per hectare`;
  }
  if (typeof result.crop === "string") return result.crop;
  if (result.prediction !== undefined) return String(result.prediction);
  return JSON.stringify(result);
}

interface PredictionHistoryCardProps {
  record: PredictionRecord;
}

const PredictionHistoryCard: React.FC<PredictionHistoryCardProps> = ({
  record,
}) => {
  const confidencePercent =
    record.confidence != null ? Math.round(record.confidence * 100) : null;
  const report = reportFromPredictionRecord(record);

  return (
    <article
      className={cn(
        "rounded-2xl border border-border border-l-4 bg-card p-6 shadow-sm",
        TYPE_STRIPE[record.type],
        bodyFont.className,
      )}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className={cn("text-lg font-semibold text-foreground", displayFont.className)}>
            {TYPE_LABELS[record.type]}
          </h3>
          <p className={cn("mt-1 text-sm text-muted-foreground", monoFont.className)}>
            {new Date(record.createdAt).toLocaleString()}
          </p>
        </div>
        {confidencePercent != null && (
          <div className="h-14 w-14">
            <CircularProgressbar
              value={confidencePercent}
              text={`${confidencePercent}%`}
              styles={buildStyles({
                textSize: "24px",
                pathColor: "#2D5A42",
                textColor: "#2C2419",
                trailColor: "#E4EBE6",
              })}
            />
          </div>
        )}
      </div>

      <div className="space-y-2 text-sm">
        <p className="text-muted-foreground">
          <span className="font-medium text-foreground">Inputs: </span>
          <span className={monoFont.className}>{formatInputs(record.values)}</span>
        </p>
        <p>
          <span className="font-medium text-foreground">Result: </span>
          <span className={cn("text-accent font-medium", displayFont.className)}>
            {formatResult(record)}
          </span>
        </p>
      </div>

      <DownloadPdfReportButton report={report} className="mt-4" />
    </article>
  );
};

export default PredictionHistoryCard;
