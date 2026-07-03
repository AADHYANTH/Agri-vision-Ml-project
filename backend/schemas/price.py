from pydantic import BaseModel, Field

from schemas.common import FeatureImportanceItem


class PriceRequest(BaseModel):
    State: str
    District: str = Field(min_length=1)
    Market: str = Field(min_length=1)
    Commodity: str = Field(min_length=1)
    Variety: str = Field(min_length=1)
    Grade: str = Field(min_length=1)


class PriceResponse(BaseModel):
    prediction: float
    confidence: float = Field(ge=0, le=1)
    probabilities: dict[str, float] | None = None
    feature_importance: list[FeatureImportanceItem] | None = None
