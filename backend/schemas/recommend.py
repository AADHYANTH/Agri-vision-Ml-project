from pydantic import BaseModel, Field

from schemas.common import FeatureImportanceItem


class RecommendRequest(BaseModel):
    Nitrogen: float = Field(ge=0, le=5)
    Potassium: float = Field(ge=5, le=205)
    phosporous: float = Field(ge=5, le=145)
    temperature: float = Field(ge=0, le=100)
    PH: float = Field(ge=0, le=14)
    Humidity: float = Field(ge=12, le=100)
    rainfall: float = Field(ge=20, le=300)


class RecommendResponse(BaseModel):
    prediction: int
    confidence: float = Field(ge=0, le=1)
    probabilities: dict[str, float] | None = None
    feature_importance: list[FeatureImportanceItem] | None = None
