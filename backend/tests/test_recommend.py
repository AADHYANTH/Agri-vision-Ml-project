from tests.conftest import VALID_RECOMMEND_PAYLOAD


def test_recommend_happy_path(client):
    response = client.post("/api/recommend", json=VALID_RECOMMEND_PAYLOAD)

    assert response.status_code == 200
    body = response.json()
    assert body["prediction"] == 2
    assert body["confidence"] is None
    assert body["feature_importance"] is not None
    assert len(body["feature_importance"]) == 2
    assert body["feature_importance"][0]["feature"] == "rainfall"


def test_recommend_validation_failure(client):
    invalid_payload = {**VALID_RECOMMEND_PAYLOAD, "Nitrogen": -1}

    response = client.post("/api/recommend", json=invalid_payload)

    assert response.status_code == 422
    assert "detail" in response.json()


def test_recommend_accepts_realistic_nitrogen(client):
    payload = {**VALID_RECOMMEND_PAYLOAD, "Nitrogen": 90}
    assert client.post("/api/recommend", json=payload).status_code == 200
    assert client.post("/api/recommend", json={**payload, "Nitrogen": 141}).status_code == 422
