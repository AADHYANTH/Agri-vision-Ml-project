from tests.conftest import VALID_PRICE_PAYLOAD


def test_price_happy_path(client):
    response = client.post("/api/price", json=VALID_PRICE_PAYLOAD)

    assert response.status_code == 200
    body = response.json()
    assert body["prediction"] == 1250.0
    assert body["confidence"] is None
    assert body["feature_importance"] is not None
    assert body["feature_importance"][0]["feature"] == "Commodity"


def test_price_validation_failure(client):
    invalid_payload = {**VALID_PRICE_PAYLOAD, "District": ""}

    response = client.post("/api/price", json=invalid_payload)

    assert response.status_code == 422
    assert "detail" in response.json()
