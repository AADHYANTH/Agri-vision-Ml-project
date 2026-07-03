from __future__ import annotations

from datetime import datetime
from typing import Any

import numpy as np
import pandas as pd

from schemas.price import PriceRequest
from schemas.recommend import RecommendRequest
from schemas.yield_predict import YieldPredictRequest


class YieldInputError(Exception):
    """Crop/season/state combination is not supported by the yield model."""


def _normalize_label(value: str) -> str:
    return " ".join(str(value).strip().split())


def _encode_label(encoder: Any, value: str) -> int:
    """Map a user-facing label to the encoder's canonical class string."""
    normalized = _normalize_label(value)
    lookup = {_normalize_label(cls): cls for cls in encoder.classes_}
    if normalized not in lookup:
        raise YieldInputError(
            "No yield estimate is available for this crop, season, and state "
            "combination. Try a different season or check that all fields match "
            "the training dataset."
        )
    return int(encoder.transform([lookup[normalized]])[0])


def unwrap_model(artifact: Any) -> tuple[Any, dict[str, Any] | None]:
    if isinstance(artifact, dict) and "model" in artifact:
        return artifact["model"], artifact
    return artifact, None


def predict_recommendation(artifact: Any, payload: RecommendRequest) -> int:
    model, _bundle = unwrap_model(artifact)
    features = np.array(
        [
            [
                payload.Nitrogen,
                payload.phosporous,
                payload.Potassium,
                payload.temperature,
                payload.Humidity,
                payload.PH,
                payload.rainfall,
            ]
        ],
        dtype=np.float32,
    )
    return int(model.predict(features)[0])


def predict_yield(artifact: Any, payload: YieldPredictRequest) -> list[float]:
    model, bundle = unwrap_model(artifact)
    if bundle is None or "label_encoders" not in bundle:
        features = _build_yield_frame(payload)
        raw_prediction = model.predict(features)
        return np.asarray(raw_prediction, dtype=float).flatten().tolist()

    frame = pd.DataFrame(
        [
            {
                "Crop": payload.Crop,
                "Season": payload.Season,
                "State": payload.State,
                "Area": payload.Area,
                "Production": payload.Production,
                "Fertilizer": payload.Fertilizer,
                "Pesticide": payload.Pesticide,
            }
        ]
    )

    for column, encoder in bundle["label_encoders"].items():
        frame[column] = frame[column].astype(str).apply(
            lambda value: _encode_label(encoder, value)
        )

    raw_prediction = model.predict(frame[bundle["feature_columns"]])
    return np.asarray(raw_prediction, dtype=float).flatten().tolist()


def _build_yield_frame(payload: YieldPredictRequest) -> pd.DataFrame:
    return pd.DataFrame(
        [
            {
                "Crop": payload.Crop,
                "Season": payload.Season,
                "State": payload.State,
                "Area": payload.Area,
                "Production": payload.Production,
                "Fertilizer": payload.Fertilizer,
                "Pesticide": payload.Pesticide,
            }
        ]
    )


def predict_price(artifact: Any, payload: PriceRequest) -> float:
    model, _bundle = unwrap_model(artifact)
    now = datetime.now()
    features = pd.DataFrame(
        [
            {
                "State": payload.State,
                "District": payload.District,
                "Market": payload.Market,
                "Commodity": payload.Commodity,
                "Variety": payload.Variety,
                "Grade": payload.Grade,
                "Arrival_Year": now.year,
                "Arrival_Month": now.month,
                "Arrival_Day": now.day,
                "Arrival_WeekOfYear": now.isocalendar().week,
                "Arrival_Season": _season_from_month(now.month),
            }
        ]
    )
    return float(model.predict(features)[0])


def _season_from_month(month: int) -> str:
    if month in {12, 1, 2}:
        return "Winter"
    if month in {3, 4, 5}:
        return "Summer"
    if month in {6, 7, 8, 9}:
        return "Monsoon"
    return "Autumn"
