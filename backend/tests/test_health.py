def test_health_all_models_loaded(client):
    response = client.get("/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "healthy"
    assert set(body["models"]) == {
        "crop_recommendation",
        "crop_yield",
        "crop_price",
        "disease",
    }
    for state in body["models"].values():
        assert state["loaded"] is True
        assert state["error"] is None


def test_health_degraded_when_models_missing(degraded_client):
    response = degraded_client.get("/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "degraded"
    for state in body["models"].values():
        assert state["loaded"] is False
        assert state["error"] is not None
