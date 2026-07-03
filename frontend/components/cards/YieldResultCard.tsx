import React from "react";
import ResultCardShell from "@/components/ui/ResultCardShell";
import DownloadPdfReportButton from "@/components/DownloadPdfReportButton";
import FeatureImportanceChart, {
  type FeatureImportanceItem,
} from "@/components/charts/FeatureImportanceChart";
import type { PredictionReportData } from "@/lib/pdfReport";
import { monoFont } from "@/lib/fontsCustom";
import { cn } from "@/lib/utils";

interface YieldResultCardProps {
  onClose: () => void;
  data: number[];
  featureImportance?: FeatureImportanceItem[];
  inputs?: Record<string, unknown>;
  confidence?: number | null;
  unavailableMessage?: string | null;
}

const YieldResultCard: React.FC<YieldResultCardProps> = ({
  onClose,
  data,
  featureImportance,
  inputs = {},
  confidence,
  unavailableMessage,
}) => {
  const hasYield = data.length > 0 && data[0] > 0;
  const resultText = hasYield
    ? `${data[0]} tonnes per hectare`
    : unavailableMessage ?? "No yield estimate available";

  const report: PredictionReportData = {
    type: "YIELD",
    inputs,
    resultText,
    confidence: hasYield ? confidence : null,
    featureImportance: hasYield ? featureImportance : undefined,
  };

  return (
    <ResultCardShell
      title="Your yield estimate"
      highlight={hasYield ? resultText : undefined}
      onClose={onClose}
    >
      {!hasYield && (
        <p className="text-muted-foreground">{unavailableMessage ?? resultText}</p>
      )}
      {hasYield && confidence != null && (
        <p className={cn("text-sm text-muted-foreground", monoFont.className)}>
          Confidence: {Math.round(confidence * 100)}%
        </p>
      )}
      {hasYield && featureImportance && featureImportance.length > 0 && (
        <FeatureImportanceChart data={featureImportance} />
      )}
      {hasYield && <DownloadPdfReportButton report={report} className="pt-2" />}
    </ResultCardShell>
  );
};

export default YieldResultCard;
