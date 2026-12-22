"""Pytest fixtures with a mocked model loader (no real model files required)."""

from __future__ import annotations

import cv2
import sys
from collections.abc import Generator
from typing import Any
from unittest.mock import MagicMock, patch

import numpy as np
import pytest
from fastapi.testclient import TestClient

# Stub TensorFlow before application modules import gradcam or tf_keras.
for _module_name in ("tensorflow", "tf_keras"):
    sys.modules.setdefault(_module_name, MagicMock())

from core import model_loader  # noqa: E402


def _mock_recommend_artifact() -> dict[str, Any]:
    model = MagicMock(spec=["predict"])
    model.predict.return_value = np.array([2])
    return {"model": model}


def _mock_yield_artifact() -> dict[str, Any]:
    model = MagicMock(spec=["predict"])
    model.predict.return_value = np.array([3.5])
    return {"model": model}


def _mock_price_artifact() -> dict[str, Any]:
    model = MagicMock(spec=["predict"])
    model.predict.return_value = np.array([1250.0])
    return {"model": model}


def _mock_disease_model() -> MagicMock:
    model = MagicMock()
    model.predict.return_value = np.array([[0.1, 0.9]])
    model.output_shape = (None, 2)
    model.class_names = ["healthy", "blight"]
    return model


def install_loaded_models() -> dict[str, model_loader.ModelState]:
    """Mark every model as loaded and attach lightweight stand-ins."""
    model_loader._set_model_state(
        "crop_recommendation", model=_mock_recommend_artifact()
    )
    model_loader._set_model_state("crop_yield", model=_mock_yield_artifact())
    model_loader._set_model_state("crop_price", model=_mock_price_artifact())
    model_loader._set_model_state("disease", model=_mock_disease_model())

    model_loader._feature_importance_cache["crop_recommendation"] = [
        {"feature": "rainfall", "importance": 0.35},
        {"feature": "humidity", "importance": 0.25},
    ]
    model_loader._feature_importance_cache["crop_yield"] = [
        {"feature": "Production", "importance": 0.4},
    ]
    model_loader._feature_importance_cache["crop_price"] = [
        {"feature": "Commodity", "importance": 0.3},
    ]
    return model_loader.get_model_states()


def install_degraded_models() -> dict[str, model_loader.ModelState]:
    """Mark every model as failed to load (for /health degraded tests)."""
    for name in model_loader.MODEL_FILENAMES:
        model_loader._set_model_state(name, error=f"{name} not available in test")
    model_loader._feature_importance_cache.clear()
    return model_loader.get_model_states()


def fake_load_all_models(_model_dir: str) -> dict[str, model_loader.ModelState]:
    return install_loaded_models()


def make_png_bytes(size: tuple[int, int] = (64, 64)) -> bytes:
    pixels = np.full((*size, 3), (0, 128, 0), dtype=np.uint8)
    return cv2.imencode(".png", pixels)[1].tobytes()


VALID_RECOMMEND_PAYLOAD = {
    "Nitrogen": 2.0,
    "Potassium": 10.0,
    "phosporous": 10.0,
    "temperature": 25.0,
    "PH": 7.0,
    "Humidity": 50.0,
    "rainfall": 100.0,
}

VALID_YIELD_PAYLOAD = {
    "Crop": "Rice",
    "Season": "Kharif",
    "State": "Kerala",
    "Area": 10.0,
    "Production": 100.0,
    "Fertilizer": 50.0,
    "Pesticide": 5.0,
}

VALID_PRICE_PAYLOAD = {
    "State": "Andhra Pradesh",
    "District": "Amarawati",
    "Market": "Atmakur",
    "Commodity": "Bunch Beans",
    "Variety": "Average",
    "Grade": "Large",
}


@pytest.fixture
def loaded_models() -> Generator[None, None, None]:
    with patch("main.load_all_models", side_effect=fake_load_all_models):
        yield


@pytest.fixture
def client(loaded_models: None) -> Generator[TestClient, None, None]:
    from main import app

    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def degraded_client() -> Generator[TestClient, None, None]:
    def _load_degraded(_model_dir: str) -> dict[str, model_loader.ModelState]:
        return install_degraded_models()

    with patch("main.load_all_models", side_effect=_load_degraded):
        from main import app

        with TestClient(app) as test_client:
            yield test_client
