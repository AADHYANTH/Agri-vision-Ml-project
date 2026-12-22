from __future__ import annotations

import json
import os

# Legacy .h5 models use scoped layer names (e.g. conv1/conv) that Keras 3 rejects.
# tf-keras (Keras 2) is required to load disease_model.h5.
os.environ.setdefault("TF_USE_LEGACY_KERAS", "1")

import logging
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import joblib

from core.config import BACKEND_DIR
from core.feature_importance import extract_feature_importance

logger = logging.getLogger(__name__)

CROP_RECOMMENDATION_FILENAME = "crop_recommendation.joblib"
CROP_YIELD_FILENAME = "crop_yield.joblib"
CROP_PRICE_FILENAME = "crop_price.joblib"
DISEASE_MODEL_FILENAME = "disease_model.h5"

MODEL_FILENAMES = {
    "crop_recommendation": CROP_RECOMMENDATION_FILENAME,
    "crop_yield": CROP_YIELD_FILENAME,
    "crop_price": CROP_PRICE_FILENAME,
    "disease": DISEASE_MODEL_FILENAME,
}


class ModelFileNotFoundError(FileNotFoundError):
    """Raised when an expected model artifact is missing on disk."""


@dataclass
class ModelState:
    loaded: bool = False
    error: str | None = None
    model: Any = field(default=None, repr=False)


_crop_recommendation_model: Any | None = None
_crop_yield_model: Any | None = None
_crop_price_model: Any | None = None
_disease_model: Any | None = None

_model_states: dict[str, ModelState] = {
    name: ModelState() for name in MODEL_FILENAMES
}

_feature_importance_cache: dict[str, list[dict[str, float | str]] | None] = {}


def get_model_states() -> dict[str, ModelState]:
    return _model_states


def all_models_loaded() -> bool:
    return all(state.loaded for state in _model_states.values())


def _resolve_model_path(model_dir: str, filename: str) -> Path:
    path = BACKEND_DIR / model_dir / filename
    if not path.is_file():
        raise ModelFileNotFoundError(
            f"Model file not found: {path.resolve()}. "
            f"Place the trained artifact at backend/{model_dir}/{filename}."
        )
    return path


def _load_joblib_model(model_dir: str, filename: str) -> Any:
    path = _resolve_model_path(model_dir, filename)
    return joblib.load(path)


def _load_keras_model(model_dir: str, filename: str) -> Any:
    path = _resolve_model_path(model_dir, filename)
    from tf_keras.models import load_model

    model = load_model(path, compile=False)
    # Keras inferred alphabetical directory order from the original training set.
    labels = json.loads(path.with_name("disease_labels.json").read_text(encoding="utf-8"))
    if (
        not isinstance(labels, list)
        or len(labels) != model.output_shape[-1]
        or not all(isinstance(label, str) and label.strip() for label in labels)
        or len(set(labels)) != len(labels)
    ):
        raise ValueError("Expected one unique disease label per model output.")
    model.class_names = labels
    return model


def _set_model_state(name: str, *, model: Any | None = None, error: str | None = None) -> None:
    global _crop_recommendation_model, _crop_yield_model, _crop_price_model, _disease_model

    loaded = model is not None and error is None
    _model_states[name] = ModelState(loaded=loaded, error=error, model=model)

    if name == "crop_recommendation":
        _crop_recommendation_model = model
    elif name == "crop_yield":
        _crop_yield_model = model
    elif name == "crop_price":
        _crop_price_model = model
    elif name == "disease":
        _disease_model = model


def get_feature_importance(name: str) -> list[dict[str, float | str]] | None:
    return _feature_importance_cache.get(name)


def load_all_models(model_dir: str) -> dict[str, ModelState]:
    """Load all model artifacts once. Missing files are recorded, not fatal."""
    _feature_importance_cache.clear()
    loaders = {
        "crop_recommendation": lambda: _load_joblib_model(model_dir, CROP_RECOMMENDATION_FILENAME),
        "crop_yield": lambda: _load_joblib_model(model_dir, CROP_YIELD_FILENAME),
        "crop_price": lambda: _load_joblib_model(model_dir, CROP_PRICE_FILENAME),
        "disease": lambda: _load_keras_model(model_dir, DISEASE_MODEL_FILENAME),
    }

    for name, loader in loaders.items():
        try:
            model = loader()
            _set_model_state(name, model=model)
            if name in {"crop_recommendation", "crop_yield", "crop_price"}:
                _feature_importance_cache[name] = extract_feature_importance(model)
                if _feature_importance_cache[name] is None:
                    logger.info(
                        "No global feature importance available for %s estimator.",
                        name,
                    )
                else:
                    logger.info("Cached feature importance for %s", name)
            logger.info("Loaded model: %s", name)
        except ModelFileNotFoundError as exc:
            _set_model_state(name, error=str(exc))
            logger.error("Startup model load failed for %s: %s", name, exc)
        except Exception as exc:
            message = f"Failed to load {name}: {exc}"
            _set_model_state(name, error=message)
            logger.exception("Startup model load failed for %s", name)

    return get_model_states()


def get_crop_recommendation_model() -> Any:
    if _crop_recommendation_model is None:
        raise RuntimeError(_model_states["crop_recommendation"].error or "crop_recommendation model not loaded")
    return _crop_recommendation_model


def get_crop_yield_model() -> Any:
    if _crop_yield_model is None:
        raise RuntimeError(_model_states["crop_yield"].error or "crop_yield model not loaded")
    return _crop_yield_model


def get_crop_price_model() -> Any:
    if _crop_price_model is None:
        raise RuntimeError(_model_states["crop_price"].error or "crop_price model not loaded")
    return _crop_price_model


def get_disease_model() -> Any:
    if _disease_model is None:
        raise RuntimeError(_model_states["disease"].error or "disease model not loaded")
    return _disease_model
