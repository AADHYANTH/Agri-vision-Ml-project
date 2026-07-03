from pydantic import BaseModel, Field


class DiseaseResponse(BaseModel):
    prediction: str
    confidence: float = Field(ge=0, le=1)
    probabilities: dict[str, float]
    heatmap_image: str | None = None
