from pydantic import BaseModel, Field

from schemas.common import FeatureImportanceItem


class YieldPredictRequest(BaseModel):
    Crop: str
    Season: str
    State: str
    Area: float = Field(ge=0)
    Production: float = Field(ge=0)
    Fertilizer: float = Field(ge=0)
    Pesticide: float = Field(ge=0)


class YieldPredictResponse(BaseModel):
    prediction: list[float]
    confidence: float | None = Field(default=None, ge=0, le=1)
    probabilities: dict[str, float] | None = None
    feature_importance: list[FeatureImportanceItem] | None = None
