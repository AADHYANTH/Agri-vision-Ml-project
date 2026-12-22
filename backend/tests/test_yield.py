from tests.conftest import VALID_YIELD_PAYLOAD


def test_yield_happy_path(client):
    response = client.post("/api/yield", json=VALID_YIELD_PAYLOAD)

    assert response.status_code == 200
    body = response.json()
    assert body["prediction"] == [3.5]
    assert body["confidence"] is None
    assert body["feature_importance"] is not None
    assert body["feature_importance"][0]["feature"] == "Production"


def test_yield_validation_failure(client):
    invalid_payload = {**VALID_YIELD_PAYLOAD, "Area": -1}

    response = client.post("/api/yield", json=invalid_payload)

    assert response.status_code == 422
    assert "detail" in response.json()
