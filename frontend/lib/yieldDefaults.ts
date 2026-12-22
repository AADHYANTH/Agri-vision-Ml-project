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
  { Crop, Season, State, Area }: Pick<YieldFormValues, "Crop" | "Season" | "State" | "Area">,
): YieldFormValues {
  return {
    Crop,
    Season,
    State,
    Area,
    Production: Area * 2.5,
    Fertilizer: Area * 50,
    Pesticide: Area * 2,
  };
}
