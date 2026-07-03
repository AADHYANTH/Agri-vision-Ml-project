import React from "react";
import ResultCardShell from "@/components/ui/ResultCardShell";
import DownloadPdfReportButton from "@/components/DownloadPdfReportButton";
import FeatureImportanceChart, {
  type FeatureImportanceItem,
} from "@/components/charts/FeatureImportanceChart";
import type { PredictionReportData } from "@/lib/pdfReport";
import type { PredictionType } from "@/lib/predictions";
import { monoFont } from "@/lib/fontsCustom";
import { cn } from "@/lib/utils";

interface RecommendationCardProps {
  onClose: () => void;
  data: string | number;
  featureImportance?: FeatureImportanceItem[];
  reportType?: Extract<PredictionType, "RECOMMENDATION" | "PRICE">;
  inputs?: Record<string, unknown>;
  confidence?: number | null;
  resultTitle?: string;
  highlightPrefix?: string;
}

const RecommendationCard: React.FC<RecommendationCardProps> = ({
  onClose,
  data,
  featureImportance,
  reportType = "RECOMMENDATION",
  inputs = {},
  confidence,
  resultTitle,
  highlightPrefix,
}) => {
  const isPrice = reportType === "PRICE";
  const title = resultTitle ?? (isPrice ? "Your price estimate" : "Your crop recommendation");
  const highlight =
    highlightPrefix != null ? `${highlightPrefix}${data}` : String(data);

  const report: PredictionReportData = {
    type: reportType,
    inputs,
    resultText: String(data),
    confidence,
    featureImportance,
  };

  return (
    <ResultCardShell title={title} highlight={highlight} onClose={onClose}>
      {confidence != null && (
        <p className={cn("text-sm text-muted-foreground", monoFont.className)}>
          Confidence: {Math.round(confidence * 100)}%
        </p>
      )}
      {featureImportance && featureImportance.length > 0 && (
        <FeatureImportanceChart data={featureImportance} />
      )}
      <DownloadPdfReportButton report={report} className="pt-2" />
    </ResultCardShell>
  );
};

export default RecommendationCard;
