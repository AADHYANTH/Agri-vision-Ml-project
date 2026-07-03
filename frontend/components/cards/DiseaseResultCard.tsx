"use client";

import React, { useMemo, useState } from "react";
import {
  CircularProgressbar,
  buildStyles,
} from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import { Button } from "@/components/ui/button";
import DownloadPdfReportButton from "@/components/DownloadPdfReportButton";
import ResultCardShell from "@/components/ui/ResultCardShell";
import type { PredictionReportData } from "@/lib/pdfReport";

export interface DiseaseResult {
  prediction: string;
  confidence: number;
  probabilities?: Record<string, number>;
  heatmap_image?: string | null;
}

interface DiseaseResultCardProps {
  onClose: () => void;
  data: DiseaseResult | null;
  originalImage?: string | null;
  inputs?: Record<string, unknown>;
}

const DiseaseResultCard = ({
  onClose,
  data,
  originalImage,
  inputs = {},
}: DiseaseResultCardProps) => {
  const [showHeatmap, setShowHeatmap] = useState(false);
  const confidencePercent = Math.round((data?.confidence ?? 0) * 100);
  const heatmapSrc = data?.heatmap_image
    ? `data:image/png;base64,${data.heatmap_image}`
    : null;

  const report = useMemo<PredictionReportData | null>(() => {
    if (!data) return null;

    const images: PredictionReportData["images"] = [];
    if (originalImage) {
      images.push({ label: "Uploaded crop image", dataUrl: originalImage });
    }
    if (heatmapSrc) {
      images.push({ label: "Heatmap overlay", dataUrl: heatmapSrc });
    }

    return {
      type: "DISEASE",
      inputs,
      resultText: data.prediction,
      confidence: data.confidence,
      images: images.length > 0 ? images : undefined,
    };
  }, [data, heatmapSrc, inputs, originalImage]);

  if (!data) {
    return (
      <ResultCardShell title="Disease check" onClose={onClose}>
        <p className="text-muted-foreground">No result available.</p>
      </ResultCardShell>
    );
  }

  return (
    <ResultCardShell
      title="Disease check result"
      highlight={data.prediction}
      onClose={onClose}
      className="max-w-xl"
    >
      <div className="flex items-center gap-4">
        <div className="h-20 w-20">
          <CircularProgressbar
            value={confidencePercent}
            text={`${confidencePercent}%`}
            styles={buildStyles({
              textSize: "22px",
              pathColor: "#2D5A42",
              textColor: "#2C2419",
              trailColor: "#E4EBE6",
            })}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          How sure the model is about this diagnosis
        </p>
      </div>

      {(originalImage || heatmapSrc) && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant={showHeatmap ? "outline" : "default"}
              size="sm"
              onClick={() => setShowHeatmap(false)}
              disabled={!originalImage}
            >
              Your photo
            </Button>
            <Button
              type="button"
              variant={showHeatmap ? "default" : "outline"}
              size="sm"
              onClick={() => setShowHeatmap(true)}
              disabled={!heatmapSrc}
            >
              Highlighted areas
            </Button>
          </div>
          <img
            src={showHeatmap && heatmapSrc ? heatmapSrc : originalImage ?? heatmapSrc ?? ""}
            alt={showHeatmap ? "Areas that influenced the diagnosis" : "Uploaded leaf photo"}
            className="max-h-64 w-full rounded-xl border border-border bg-muted object-contain"
          />
          {showHeatmap && (
            <p className="text-xs text-muted-foreground">
              Brighter areas are where the model looked most closely.
            </p>
          )}
        </div>
      )}

      {report && <DownloadPdfReportButton report={report} className="pt-2" />}
    </ResultCardShell>
  );
};

export default DiseaseResultCard;
