import priceFilterIndexJson from "@/constants/priceFilterIndex.json";
import { priceFieldOptions, type PriceOptionField } from "@/constants/priceOptions";

interface PriceFilterIndex {
  districtsByState: Record<string, string[]>;
  marketsByStateDistrict: Record<string, string[]>;
  commoditiesByState: Record<string, string[]>;
  varietiesByStateCommodity: Record<string, string[]>;
  gradesByStateCommodityVariety: Record<string, string[]>;
}

const priceFilterIndex = priceFilterIndexJson as PriceFilterIndex;

function comboKey(...parts: string[]): string {
  return parts.map((part) => part.trim()).join("|");
}

export function getDistrictsForState(state: string | undefined): string[] {
  if (!state) {
    return [];
  }
  return priceFilterIndex.districtsByState[state] ?? [];
}

export function getMarketsForStateDistrict(
  state: string | undefined,
  district: string | undefined,
): string[] {
  if (!state || !district) {
    return [];
  }
  return priceFilterIndex.marketsByStateDistrict[comboKey(state, district)] ?? [];
}

export function getCommoditiesForState(state: string | undefined): string[] {
  if (!state) {
    return [];
  }
  return (
    priceFilterIndex.commoditiesByState[state] ?? priceFieldOptions.Commodity
  );
}

export function getVarietiesForStateCommodity(
  state: string | undefined,
  commodity: string | undefined,
): string[] {
  if (!state || !commodity) {
    return [];
  }
  return (
    priceFilterIndex.varietiesByStateCommodity[comboKey(state, commodity)] ?? []
  );
}

export function getGradesForSelection(
  state: string | undefined,
  commodity: string | undefined,
  variety: string | undefined,
): string[] {
  if (!state || !commodity || !variety) {
    return [];
  }
  return (
    priceFilterIndex.gradesByStateCommodityVariety[
      comboKey(state, commodity, variety)
    ] ?? priceFieldOptions.Grade
  );
}

export function isValidSelection(
  field: PriceOptionField,
  values: {
    State?: string;
    District?: string;
    Market?: string;
    Commodity?: string;
    Variety?: string;
    Grade?: string;
  },
): boolean {
  const { State, District, Market, Commodity, Variety, Grade } = values;
  switch (field) {
    case "State":
      return Boolean(State);
    case "District":
      return Boolean(District && getDistrictsForState(State).includes(District));
    case "Market":
      return Boolean(
        Market && getMarketsForStateDistrict(State, District).includes(Market),
      );
    case "Commodity":
      return Boolean(
        Commodity && getCommoditiesForState(State).includes(Commodity),
      );
    case "Variety":
      return Boolean(
        Variety &&
          getVarietiesForStateCommodity(State, Commodity).includes(Variety),
      );
    case "Grade":
      return Boolean(
        Grade &&
          getGradesForSelection(State, Commodity, Variety).includes(Grade),
      );
    default:
      return false;
  }
}
