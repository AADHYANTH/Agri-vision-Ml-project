export type PredictionType =
  | "RECOMMENDATION"
  | "YIELD"
  | "PRICE"
  | "DISEASE";

export interface SavePredictionInput {
  type: PredictionType;
  values: Record<string, unknown>;
  result: Record<string, unknown> | object;
  confidence?: number | null;
  name?: string;
}

export interface PredictionRecord {
  id: string;
  type: PredictionType;
  name: string | null;
  values: unknown;
  result: unknown;
  confidence: number | null;
  createdAt: string;
}

export interface PredictionsPage {
  predictions: PredictionRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function savePrediction(record: SavePredictionInput): void {
  void fetch("/api/predictions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(record),
  })
    .then(async (response) => {
      if (!response.ok) {
        const detail = await response.text();
        console.error("Failed to save prediction:", detail);
      }
    })
    .catch((error) => {
      console.error("Failed to save prediction:", error);
    });
}
