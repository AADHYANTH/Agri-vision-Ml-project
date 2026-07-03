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


def build_from_csv(csv_path: Path) -> tuple[dict[str, list[str]], dict[str, object]]:
    df = pd.read_csv(csv_path)
    missing = [column for column in CATEGORICAL_COLUMNS if column not in df.columns]
    if missing:
        raise ValueError(f"CSV is missing required columns: {missing}")

    for column in CATEGORICAL_COLUMNS:
        df[column] = df[column].astype(str).str.strip()

    flat_options = {
        column: sorted(df[column].unique().tolist()) for column in CATEGORICAL_COLUMNS
    }

    filter_index = {
        "districtsByState": (
            df.groupby("State")["District"]
            .apply(lambda values: sorted(values.unique().tolist()))
            .to_dict()
        ),
        "marketsByStateDistrict": {
            f"{state}|{district}": sorted(group["Market"].unique().tolist())
            for (state, district), group in df.groupby(["State", "District"])
        },
        "commoditiesByState": (
            df.groupby("State")["Commodity"]
            .apply(lambda values: sorted(values.unique().tolist()))
            .to_dict()
        ),
        "varietiesByStateCommodity": {
            f"{state}|{commodity}": sorted(group["Variety"].unique().tolist())
            for (state, commodity), group in df.groupby(["State", "Commodity"])
        },
        "gradesByStateCommodityVariety": {
            f"{state}|{commodity}|{variety}": sorted(group["Grade"].unique().tolist())
            for (state, commodity, variety), group in df.groupby(
                ["State", "Commodity", "Variety"]
            )
        },
    }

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
