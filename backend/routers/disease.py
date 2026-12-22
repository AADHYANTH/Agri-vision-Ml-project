import logging
import os
from asyncio import Semaphore

# OpenCV reads its decoding limit when the module is first loaded.
os.environ.setdefault("OPENCV_IO_MAX_IMAGE_PIXELS", "20000000")

import cv2

import numpy as np
from fastapi import APIRouter, File, HTTPException, UploadFile
from starlette.concurrency import run_in_threadpool

from core.gradcam import generate_gradcam_overlay
from core.model_loader import get_disease_model, get_model_states
from schemas.disease import DiseaseResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["disease"])

_inference_slot = Semaphore(1)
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

    if not contents.startswith((b"\xff\xd8\xff", b"\x89PNG\r\n\x1a\n")):
        raise HTTPException(status_code=422, detail="Only JPEG and PNG images are supported.")


def _preprocess_image(contents: bytes) -> tuple[np.ndarray, np.ndarray]:
    try:
        bgr = cv2.imdecode(np.frombuffer(contents, dtype=np.uint8), cv2.IMREAD_COLOR)
    except cv2.error as exc:
        raise HTTPException(status_code=422, detail="Use a valid image up to 20 megapixels.") from exc
    if bgr is None:
        raise HTTPException(status_code=422, detail="Image decoding failed.")

    # The training dataset used bilinear resizing and unnormalized RGB pixels.
    resized = cv2.resize(bgr, (64, 64), interpolation=cv2.INTER_LINEAR)
    rgb = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)
    return rgb[None, ...].astype(np.float32), rgb


@router.post("/disease", response_model=DiseaseResponse)
async def predict_disease(
    file: UploadFile = File(..., description="Crop leaf image (JPEG or PNG, max 5MB)"),
) -> DiseaseResponse:
    _ensure_model_loaded()

    contents = await file.read(MAX_FILE_SIZE_BYTES + 1)
    _validate_upload(file, contents)
    async with _inference_slot:
        return await run_in_threadpool(_classify, contents)


def _classify(contents: bytes) -> DiseaseResponse:

    try:
        model = get_disease_model()
        batch, original_rgb = _preprocess_image(contents)
        probabilities_array = model.predict(batch, verbose=0)[0]
        labels = model.class_names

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
