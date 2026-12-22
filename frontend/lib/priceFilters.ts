import priceFilterIndexJson from "@/constants/priceFilterIndex.json";
import type { PriceOptionField } from "@/constants/priceOptions";

type Varieties = Record<string, string[]>;
type Commodities = Record<string, Varieties>;
type Markets = Record<string, Commodities>;
type Districts = Record<string, Markets>;
type PriceIndex = Record<string, Districts>;

const priceIndex: PriceIndex = priceFilterIndexJson;
const states = Object.keys(priceIndex);
const empty: string[] = [];

function lookup<T>(entries: Record<string, T> | undefined, key?: string): T | undefined {
  return entries && key && Object.hasOwn(entries, key) ? entries[key] : undefined;
}

export function getPriceOptions({
  State,
  District,
  Market,
  Commodity,
  Variety,
}: Partial<Record<PriceOptionField, string>>): Record<PriceOptionField, string[]> {
  const districts = lookup(priceIndex, State);
  const markets = lookup(districts, District);
  const commodities = lookup(markets, Market);
  const varieties = lookup(commodities, Commodity);
  return {
    State: states,
    District: districts ? Object.keys(districts) : empty,
    Market: markets ? Object.keys(markets) : empty,
    Commodity: commodities ? Object.keys(commodities) : empty,
    Variety: varieties ? Object.keys(varieties) : empty,
    Grade: lookup(varieties, Variety) ?? empty,
  };
}
