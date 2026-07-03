import logging

import numpy as np
from fastapi import APIRouter, HTTPException

from core.inference import YieldInputError, predict_yield, unwrap_model
from core.model_loader import get_crop_yield_model, get_feature_importance, get_model_states
from schemas.common import FeatureImportanceItem
from schemas.yield_predict import YieldPredictRequest, YieldPredictResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["yield"])


def _ensure_model_loaded() -> None:
    if not get_model_states()["crop_yield"].loaded:
        raise HTTPException(
            status_code=503,
            detail="Crop yield model is not loaded.",
        )


@router.post("/yield", response_model=YieldPredictResponse)
async def predict_yield_route(payload: YieldPredictRequest) -> YieldPredictResponse:
    _ensure_model_loaded()

    try:
        artifact = get_crop_yield_model()
        prediction = predict_yield(artifact, payload)

        probabilities: dict[str, float] | None = None
        confidence = 1.0
        model, _bundle = unwrap_model(artifact)

        if hasattr(model, "predict_proba"):
            from core.inference import _build_yield_frame

            features = _build_yield_frame(payload)
            proba = model.predict_proba(features)[0]
            classes = model.classes_
            probabilities = {str(label): float(score) for label, score in zip(classes, proba)}
            confidence = float(np.max(proba))

        cached_importance = get_feature_importance("crop_yield")
        feature_importance = (
            [FeatureImportanceItem(**item) for item in cached_importance]
            if cached_importance
            else None
        )

        return YieldPredictResponse(
            prediction=prediction,
            confidence=confidence,
            probabilities=probabilities,
            feature_importance=feature_importance,
        )
    except HTTPException:
        raise
    except YieldInputError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception:
        logger.exception("Yield prediction inference failed")
        raise HTTPException(
            status_code=500,
            detail="An error occurred during prediction.",
        ) from None
