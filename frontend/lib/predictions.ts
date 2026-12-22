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

export const browserHistoryOnly = process.env.NEXT_PUBLIC_HISTORY_MODE === "browser";
const historyKey = "agrivision.history";
const tokenKey = "agrivision.historyToken";

function token() {
  let key = localStorage.getItem(tokenKey);
  if (!key) {
    key = crypto.randomUUID();
    localStorage.setItem(tokenKey, key);
  }
  return key;
}

function localResults(): PredictionRecord[] {
  return JSON.parse(localStorage.getItem(historyKey) ?? "[]");
}

export async function loadHistory(page: number, type: PredictionType | "ALL"): Promise<PredictionsPage> {
  const limit = 10;
  if (browserHistoryOnly) {
    const results = localResults().filter(item => type === "ALL" || item.type === type);
    return {
      predictions: results.slice((page - 1) * limit, page * limit),
      pagination: {
        page, limit, total: results.length, totalPages: Math.max(1, Math.ceil(results.length / limit)),
      },
    };
  }
  const params = new URLSearchParams({ page: String(page), limit: String(limit), type });
  const response = await fetch(`/api/predictions?${params}`, {
    headers: { "X-History-Key": token() },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Failed to load prediction history");
  return response.json();
}

export async function savePrediction(record: SavePredictionInput): Promise<void> {
  window.dispatchEvent(new Event("agrivision:saving"));
  try {
    if (browserHistoryOnly) {
      const entry: PredictionRecord = {
        ...record, id: crypto.randomUUID(), name: record.name ?? record.type,
        confidence: record.confidence ?? null, createdAt: new Date().toISOString(),
      };
      localStorage.setItem(historyKey, JSON.stringify([entry, ...localResults()].slice(0, 50)));
      return;
    }
    const response = await fetch("/api/predictions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-History-Key": token() },
      body: JSON.stringify(record),
    });
    if (!response.ok) throw new Error("Failed to save prediction");
  } catch {
    window.dispatchEvent(new Event("agrivision:save-failed"));
  }
}
