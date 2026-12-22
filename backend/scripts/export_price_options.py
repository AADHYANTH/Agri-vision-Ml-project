#!/usr/bin/env python3
"""Export price dropdown values and cascading filter index for the frontend."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import pandas as pd

BACKEND_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CSV = BACKEND_ROOT / "data" / "price_training.csv"
FRONTEND_CONSTANTS = BACKEND_ROOT.parent / "frontend" / "constants"
OPTIONS_PATH = FRONTEND_CONSTANTS / "priceOptions.json"
INDEX_PATH = FRONTEND_CONSTANTS / "priceFilterIndex.json"

CATEGORICAL_COLUMNS = ["State", "District", "Market", "Commodity", "Variety", "Grade"]

Varieties = dict[str, list[str]]
Commodities = dict[str, Varieties]
Markets = dict[str, Commodities]
Districts = dict[str, Markets]
PriceIndex = dict[str, Districts]


def build_from_csv(csv_path: Path) -> tuple[dict[str, list[str]], PriceIndex]:
    df = pd.read_csv(csv_path, dtype=str, keep_default_na=False)
    missing = [column for column in CATEGORICAL_COLUMNS if column not in df.columns]
    if missing:
        raise ValueError(f"CSV is missing required columns: {missing}")

    rows = df[CATEGORICAL_COLUMNS].apply(lambda column: column.str.strip())
    rows = rows[(rows != "").all(axis=1)].drop_duplicates().sort_values(CATEGORICAL_COLUMNS)

    flat_options = {
        column: sorted(rows[column].unique().tolist()) for column in CATEGORICAL_COLUMNS
    }

    filter_index: PriceIndex = {}
    for state, district, market, commodity, variety, grade in rows.itertuples(index=False, name=None):
        state_entries = filter_index.setdefault(state, {})
        district_entries = state_entries.setdefault(district, {})
        market_entries = district_entries.setdefault(market, {})
        commodity_entries = market_entries.setdefault(commodity, {})
        commodity_entries.setdefault(variety, []).append(grade)

    return flat_options, filter_index


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--csv",
        type=Path,
        default=DEFAULT_CSV,
        help=f"Training CSV path (default: {DEFAULT_CSV})",
    )
    args = parser.parse_args()

    if not args.csv.is_file():
        print(
            f"Training CSV not found: {args.csv}. "
            "Place mandi price data at backend/data/price_training.csv.",
            file=sys.stderr,
        )
        return 1

    flat_options, filter_index = build_from_csv(args.csv)
    FRONTEND_CONSTANTS.mkdir(parents=True, exist_ok=True)
    OPTIONS_PATH.write_text(json.dumps(flat_options, indent=2) + "\n", encoding="utf-8")
    INDEX_PATH.write_text(json.dumps(filter_index), encoding="utf-8")

    print(f"Wrote {OPTIONS_PATH}")
    print(f"Wrote {INDEX_PATH} ({INDEX_PATH.stat().st_size:,} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
