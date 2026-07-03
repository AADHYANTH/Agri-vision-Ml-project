import logging

import numpy as np
from fastapi import APIRouter, HTTPException

from core.inference import predict_recommendation, unwrap_model
from core.model_loader import get_crop_recommendation_model, get_feature_importance, get_model_states
from schemas.common import FeatureImportanceItem
from schemas.recommend import RecommendRequest, RecommendResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["recommend"])


def _ensure_model_loaded() -> None:
    if not get_model_states()["crop_recommendation"].loaded:
        raise HTTPException(
            status_code=503,
            detail="Crop recommendation model is not loaded.",
        )


@router.post("/recommend", response_model=RecommendResponse)
async def recommend_crop(payload: RecommendRequest) -> RecommendResponse:
    _ensure_model_loaded()

    try:
        artifact = get_crop_recommendation_model()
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
        prediction = predict_recommendation(artifact, payload)

        probabilities: dict[str, float] | None = None
        confidence = 1.0

        if hasattr(model, "predict_proba"):
            proba = model.predict_proba(features)[0]
            classes = model.classes_
            probabilities = {str(label): float(score) for label, score in zip(classes, proba)}
            confidence = float(np.max(proba))

        cached_importance = get_feature_importance("crop_recommendation")
        feature_importance = (
            [FeatureImportanceItem(**item) for item in cached_importance]
            if cached_importance
            else None
        )

        return RecommendResponse(
            prediction=prediction,
            confidence=confidence,
            probabilities=probabilities,
            feature_importance=feature_importance,
        )
    except HTTPException:
        raise
    except Exception:
        logger.exception("Crop recommendation inference failed")
        raise HTTPException(
            status_code=500,
            detail="An error occurred during prediction.",
        ) from None
