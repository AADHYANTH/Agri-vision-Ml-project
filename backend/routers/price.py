import logging

import numpy as np
from fastapi import APIRouter, HTTPException

from core.inference import predict_price, unwrap_model
from core.model_loader import get_crop_price_model, get_feature_importance, get_model_states
from schemas.common import FeatureImportanceItem
from schemas.price import PriceRequest, PriceResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["price"])


def _ensure_model_loaded() -> None:
    if not get_model_states()["crop_price"].loaded:
        raise HTTPException(
            status_code=503,
            detail="Crop price model is not loaded.",
        )


@router.post("/price", response_model=PriceResponse)
async def predict_price_route(payload: PriceRequest) -> PriceResponse:
    _ensure_model_loaded()

    try:
        artifact = get_crop_price_model()
        model, _bundle = unwrap_model(artifact)
        prediction = predict_price(artifact, payload)

        probabilities: dict[str, float] | None = None
        confidence = 1.0

        if hasattr(model, "predict_proba"):
            from datetime import datetime

            import pandas as pd

            from core.inference import _season_from_month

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
            proba = model.predict_proba(features)[0]
            classes = model.classes_
            probabilities = {str(label): float(score) for label, score in zip(classes, proba)}
            confidence = float(np.max(proba))

        cached_importance = get_feature_importance("crop_price")
        feature_importance = (
            [FeatureImportanceItem(**item) for item in cached_importance]
            if cached_importance
            else None
        )

        return PriceResponse(
            prediction=prediction,
            confidence=confidence,
            probabilities=probabilities,
            feature_importance=feature_importance,
        )
    except HTTPException:
        raise
    except Exception:
        logger.exception("Price prediction inference failed")
        raise HTTPException(
            status_code=500,
            detail="An error occurred during prediction.",
        ) from None
