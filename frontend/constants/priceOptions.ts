import priceOptionsJson from "./priceOptions.json";

export type PriceOptionField =
  | "State"
  | "District"
  | "Market"
  | "Commodity"
  | "Variety"
  | "Grade";

export const priceFieldOptions = priceOptionsJson as Record<PriceOptionField, string[]>;

export const priceDefaults: Record<PriceOptionField, string> = {
  State: "Gujarat",
  District: "Amreli",
  Market: "Damnagar",
  Commodity: "Bhindi(Ladies Finger)",
  Variety: "Bhindi",
  Grade: "FAQ",
};
