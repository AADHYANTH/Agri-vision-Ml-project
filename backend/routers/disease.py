import io
import logging

import numpy as np
from fastapi import APIRouter, File, HTTPException, UploadFile
from PIL import Image

from core.gradcam import generate_gradcam_overlay
from core.model_loader import get_disease_model, get_model_states
from schemas.disease import DiseaseResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["disease"])

MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png"}
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png"}


def _ensure_model_loaded() -> None:
    if not get_model_states()["disease"].loaded:
        raise HTTPException(
            status_code=503,
            detail="Disease detection model is not loaded.",
        )


def _validate_upload(file: UploadFile, contents: bytes) -> None:
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=422,
            detail="Only JPEG and PNG images are supported.",
        )

    if file.filename:
        extension = "." + file.filename.rsplit(".", 1)[-1].lower()
        if extension not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=422,
                detail="Only JPEG and PNG images are supported.",
            )

    if len(contents) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=422,
            detail="Image must be smaller than 5MB.",
        )

    try:
        with Image.open(io.BytesIO(contents)) as image:
            if image.format not in {"JPEG", "PNG"}:
                raise HTTPException(
                    status_code=422,
                    detail="Only JPEG and PNG images are supported.",
                )
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Uploaded file is not a valid image.",
        ) from None


def _preprocess_image(contents: bytes) -> tuple[np.ndarray, np.ndarray]:
    from tf_keras.applications.densenet import preprocess_input

    with Image.open(io.BytesIO(contents)) as image:
        rgb_image = image.convert("RGB").resize((64, 64))
        original_rgb = np.asarray(rgb_image, dtype=np.uint8)
        array = np.asarray(rgb_image, dtype=np.float32)
        batch = np.expand_dims(array, axis=0)
        return preprocess_input(batch), original_rgb


def _class_labels(model) -> list[str]:
    if hasattr(model, "class_names") and model.class_names:
        return [str(label) for label in model.class_names]

    output_dim = int(model.output_shape[-1])
    return [str(index) for index in range(output_dim)]


@router.post("/disease", response_model=DiseaseResponse)
async def predict_disease(
    file: UploadFile = File(..., description="Crop leaf image (JPEG or PNG, max 5MB)"),
) -> DiseaseResponse:
    _ensure_model_loaded()

    contents = await file.read()
    _validate_upload(file, contents)

    try:
        model = get_disease_model()
        batch, original_rgb = _preprocess_image(contents)
        probabilities_array = model.predict(batch, verbose=0)[0]
        labels = _class_labels(model)

        probabilities = {
            label: float(score)
            for label, score in zip(labels, probabilities_array)
        }
        predicted_index = int(np.argmax(probabilities_array))
        prediction = labels[predicted_index]
        confidence = float(probabilities_array[predicted_index])

        heatmap_image: str | None = None
        try:
            heatmap_image = generate_gradcam_overlay(
                model,
                batch,
                original_rgb,
                predicted_index,
            )
        except Exception:
            logger.exception("Grad-CAM generation failed; returning prediction without heatmap")

        return DiseaseResponse(
            prediction=prediction,
            confidence=confidence,
            probabilities=probabilities,
            heatmap_image=heatmap_image,
        )
    except HTTPException:
        raise
    except Exception:
        logger.exception("Disease prediction inference failed")
        raise HTTPException(
            status_code=500,
            detail="An error occurred during prediction.",
        ) from None
