from unittest.mock import patch

import numpy as np

from tests.conftest import make_png_bytes


def _fake_preprocess(_contents: bytes) -> tuple[np.ndarray, np.ndarray]:
    batch = np.zeros((1, 64, 64, 3), dtype=np.float32)
    original = np.zeros((64, 64, 3), dtype=np.uint8)
    return batch, original


@patch("routers.disease.generate_gradcam_overlay", return_value="aGVsbG8=")
@patch("routers.disease._preprocess_image", side_effect=_fake_preprocess)
def test_disease_happy_path(_mock_preprocess, _mock_gradcam, client):
    response = client.post(
        "/api/disease",
        files={"file": ("leaf.png", make_png_bytes(), "image/png")},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["prediction"] == "blight"
    assert body["confidence"] == 0.9
    assert body["heatmap_image"] == "aGVsbG8="
    assert "probabilities" in body


def test_disease_validation_unsupported_type(client):
    response = client.post(
        "/api/disease",
        files={"file": ("notes.txt", b"not an image", "text/plain")},
    )

    assert response.status_code == 422
    assert response.json()["detail"] == "Only JPEG and PNG images are supported."


def test_disease_validation_missing_file(client):
    response = client.post("/api/disease")

    assert response.status_code == 422
    assert "detail" in response.json()


def test_training_pixel_range_and_rgb_order():
    import cv2
    from routers.disease import _preprocess_image

    pixels = np.full((128, 128, 3), (5, 80, 200), dtype=np.uint8)
    batch, rgb = _preprocess_image(cv2.imencode(".png", pixels)[1].tobytes())
    assert batch.shape == (1, 64, 64, 3)
    assert batch.dtype == np.float32
    assert batch[0, 0, 0].tolist() == [200, 80, 5]
    np.testing.assert_array_equal(batch[0], rgb)


def test_invalid_png(client):
    response = client.post(
        "/api/disease",
        files={"file": ("leaf.png", b"bad image", "image/png")},
    )
    assert response.status_code == 422
