from __future__ import annotations

import logging
from typing import Any

import numpy as np

logger = logging.getLogger(__name__)


def _normalize_importances(importances: np.ndarray) -> np.ndarray:
    values = np.abs(np.asarray(importances, dtype=float).flatten())
    total = values.sum()
    if total <= 0:
        return values
    return values / total


def _top_feature_importance(
    feature_names: list[str],
    importances: np.ndarray,
    *,
    top_k: int = 5,
) -> list[dict[str, float | str]]:
    if len(feature_names) != len(importances):
        logger.warning(
            "Feature name count (%s) does not match importance count (%s).",
            len(feature_names),
            len(importances),
        )
        return []

    normalized = _normalize_importances(importances)
    indices = np.argsort(normalized)[::-1][:top_k]
    return [
        {"feature": feature_names[index], "importance": float(normalized[index])}
        for index in indices
    ]


def _resolve_feature_names(model: Any, bundle: dict[str, Any] | None) -> list[str]:
    if bundle and bundle.get("feature_columns"):
        return [str(name) for name in bundle["feature_columns"]]

    if hasattr(model, "feature_names_in_"):
        return [str(name) for name in model.feature_names_in_]

    if hasattr(model, "steps"):
        preprocessor = model.steps[0][1]
        if hasattr(preprocessor, "get_feature_names_out"):
            return [
                str(name).split("__", 1)[-1]
                for name in preprocessor.get_feature_names_out()
            ]

    return []


def _final_estimator(model: Any) -> Any:
    if hasattr(model, "steps"):
        return model.steps[-1][1]
    return model


def extract_feature_importance(artifact: Any) -> list[dict[str, float | str]] | None:
    """Return global top-5 feature importance for a joblib artifact, if supported."""
    bundle = artifact if isinstance(artifact, dict) else None
    model = bundle["model"] if bundle and "model" in bundle else artifact
    feature_names = _resolve_feature_names(model, bundle)
    estimator = _final_estimator(model)

    if hasattr(estimator, "feature_importances_"):
        importances = np.asarray(estimator.feature_importances_, dtype=float)
        if feature_names:
            return _top_feature_importance(feature_names, importances)
        return None

    if hasattr(estimator, "coef_"):
        coefficients = np.asarray(estimator.coef_, dtype=float)
        if coefficients.ndim > 1:
            coefficients = np.mean(np.abs(coefficients), axis=0)
        else:
            coefficients = np.abs(coefficients)
        if feature_names:
            return _top_feature_importance(feature_names, coefficients)
        return None

    # LinearSVC, SVR, k-NN, and similar estimators expose neither attribute.
    # Per-prediction local explanations are intentionally omitted here.
    return None
