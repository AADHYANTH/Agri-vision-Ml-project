import type { FeatureImportanceItem } from "@/components/charts/FeatureImportanceChart";
import type { PredictionType } from "@/lib/predictions";

const GREEN = { r: 22, g: 163, b: 74 } as const;
const DARK = { r: 17, g: 24, b: 39 } as const;
const MUTED = { r: 107, g: 114, b: 128 } as const;

const TYPE_TITLES: Record<PredictionType, string> = {
  RECOMMENDATION: "Crop Recommendation",
  YIELD: "Yield Prediction",
  PRICE: "Price Prediction",
  DISEASE: "Disease Detection",
};

export interface PredictionReportImage {
  label: string;
  dataUrl: string;
}

export interface PredictionReportData {
  type: PredictionType;
  inputs: Record<string, unknown>;
  resultText: string;
  confidence?: number | null;
  featureImportance?: FeatureImportanceItem[];
  images?: PredictionReportImage[];
  timestamp?: Date | string;
}

function formatTimestamp(value: Date | string | undefined): string {
  const date = value ? new Date(value) : new Date();
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatInputValue(value: unknown): string {
  if (value == null) {
    return "—";
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return String(value);
}

function ensurePageSpace(
  doc: import("jspdf").jsPDF,
  y: number,
  needed: number,
): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + needed > pageHeight - 14) {
    doc.addPage();
    return 20;
  }
  return y;
}

function drawSectionHeading(doc: import("jspdf").jsPDF, y: number, text: string): number {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(DARK.r, DARK.g, DARK.b);
  doc.text(text, 14, y);
  return y + 8;
}

function drawFeatureImportance(
  doc: import("jspdf").jsPDF,
  y: number,
  items: FeatureImportanceItem[],
): number {
  y = drawSectionHeading(doc, y, "What drives this model's predictions");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
  doc.text(
    "Global feature importance across training data, not specific to this input.",
    14,
    y,
  );
  y += 10;

  const barOriginX = 90;
  const barMaxWidth = 90;

  items.forEach((item) => {
    y = ensurePageSpace(doc, y, 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(DARK.r, DARK.g, DARK.b);
    doc.text(item.feature, 14, y);

    doc.setFillColor(GREEN.r, GREEN.g, GREEN.b);
    doc.roundedRect(barOriginX, y - 4, barMaxWidth * item.importance, 5, 1, 1, "F");

    doc.setFontSize(9);
    doc.setTextColor(GREEN.r, GREEN.g, GREEN.b);
    doc.text(
      `${Math.round(item.importance * 100)}%`,
      barOriginX + barMaxWidth + 4,
      y,
    );
    y += 10;
  });

  return y + 4;
}

function drawImages(
  doc: import("jspdf").jsPDF,
  y: number,
  images: PredictionReportImage[],
): number {
  y = drawSectionHeading(doc, y, "Visual analysis");

  for (const image of images) {
    y = ensurePageSpace(doc, y, 70);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(DARK.r, DARK.g, DARK.b);
    doc.text(image.label, 14, y);
    y += 4;

    try {
      const format = image.dataUrl.includes("image/jpeg") ? "JPEG" : "PNG";
      doc.addImage(image.dataUrl, format, 14, y, 80, 60);
      y += 66;
    } catch {
      doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
      doc.text("Image could not be embedded in this report.", 14, y + 6);
      y += 14;
    }
  }

  return y;
}

export async function downloadPredictionPdf(
  report: PredictionReportData,
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  let y = 18;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(GREEN.r, GREEN.g, GREEN.b);
  doc.text("AgriVision Prediction Report", 14, y);

  y += 10;
  doc.setFontSize(13);
  doc.setTextColor(DARK.r, DARK.g, DARK.b);
  doc.text(TYPE_TITLES[report.type], 14, y);

  y += 8;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(MUTED.r, MUTED.g, MUTED.b);
  doc.text(`Generated: ${formatTimestamp(report.timestamp)}`, 14, y);

  y += 12;
  y = drawSectionHeading(doc, y, "Inputs");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(DARK.r, DARK.g, DARK.b);

  const inputEntries = Object.entries(report.inputs);
  if (inputEntries.length === 0) {
    doc.text("—", 14, y);
    y += 8;
  } else {
    inputEntries.forEach(([key, value]) => {
      y = ensurePageSpace(doc, y, 8);
      doc.text(`${key}: ${formatInputValue(value)}`, 14, y);
      y += 6;
    });
  }

  y += 4;
  y = drawSectionHeading(doc, y, "Result");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(DARK.r, DARK.g, DARK.b);
  doc.text(report.resultText, 14, y);
  y += 10;

  if (report.confidence != null) {
    y = drawSectionHeading(doc, y, "Confidence");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(GREEN.r, GREEN.g, GREEN.b);
    doc.text(`${Math.round(report.confidence * 100)}%`, 14, y);
    y += 10;
  }

  if (report.featureImportance && report.featureImportance.length > 0) {
    y = drawFeatureImportance(doc, y, report.featureImportance);
  }

  if (report.images && report.images.length > 0) {
    y = drawImages(doc, y, report.images);
  }

  const stamp = formatTimestamp(report.timestamp).replace(/[/,: ]+/g, "-");
  const filename = `agrivision-${report.type.toLowerCase()}-${stamp}.pdf`;
  doc.save(filename);
}

export function reportFromPredictionRecord(
  record: import("@/lib/predictions").PredictionRecord,
): PredictionReportData {
  const result = (record.result ?? {}) as Record<string, unknown>;
  const values = (record.values ?? {}) as Record<string, unknown>;
  const featureImportance = Array.isArray(result.feature_importance)
    ? (result.feature_importance as FeatureImportanceItem[])
    : undefined;

  let resultText = "—";
  if (record.type === "DISEASE" && typeof result.prediction === "string") {
    resultText = result.prediction;
  } else if (record.type === "YIELD" && Array.isArray(result.prediction)) {
    resultText = `${result.prediction[0]} tonnes per hectare`;
  } else if (typeof result.crop === "string") {
    resultText = result.crop;
  } else if (result.prediction !== undefined) {
    resultText = String(result.prediction);
  }

  const images: PredictionReportImage[] = [];
  if (record.type === "DISEASE") {
    if (typeof result.heatmap_image === "string" && result.heatmap_image) {
      images.push({
        label: "Grad-CAM heatmap overlay",
        dataUrl: `data:image/png;base64,${result.heatmap_image}`,
      });
    }
    if (typeof result.original_image === "string" && result.original_image) {
      images.push({
        label: "Uploaded crop image",
        dataUrl: result.original_image,
      });
    }
  }

  return {
    type: record.type,
    inputs: values,
    resultText,
    confidence: record.confidence,
    featureImportance,
    images: images.length > 0 ? images : undefined,
    timestamp: record.createdAt,
  };
}
