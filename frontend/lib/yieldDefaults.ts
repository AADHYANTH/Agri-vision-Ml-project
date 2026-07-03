import type { CropRecommendationFormValues } from "@/lib/schemas/cropRecommendation";

export interface YieldFormValues {
  Crop: string;
  Season: string;
  State: string;
  Area: number;
  Production: number;
  Fertilizer: number;
  Pesticide: number;
}

/** Typical per-hectare assumptions used when the user chooses quick estimate mode. */
export function applyQuickYieldDefaults(
  values: Pick<YieldFormValues, "Crop" | "Season" | "State" | "Area"> &
    Partial<Pick<YieldFormValues, "Production" | "Fertilizer" | "Pesticide">>,
): YieldFormValues {
  const area = Math.max(values.Area, 0.1);

  return {
    Crop: values.Crop,
    Season: values.Season,
    State: values.State,
    Area: area,
    Production:
      values.Production ?? Math.round(area * 2.5 * 10) / 10,
    Fertilizer: values.Fertilizer ?? Math.round(area * 50),
    Pesticide: values.Pesticide ?? Math.round(area * 2),
  };
}

// Re-export guard so yield page can share types without importing crop schema by mistake.
export type { CropRecommendationFormValues };
