"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  downloadPredictionPdf,
  type PredictionReportData,
} from "@/lib/pdfReport";

interface DownloadPdfReportButtonProps {
  report: PredictionReportData;
  className?: string;
}

const DownloadPdfReportButton = ({
  report,
  className,
}: DownloadPdfReportButtonProps) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      await downloadPredictionPdf(report);
    } catch (downloadError) {
      console.error(downloadError);
      setError("Could not save the report. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className={className}>
      <Button
        type="button"
        variant="outline"
        onClick={() => void handleDownload()}
        disabled={isGenerating}
      >
        {isGenerating ? "Saving report…" : "Save this report (PDF)"}
      </Button>
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
  );
};

export default DownloadPdfReportButton;
