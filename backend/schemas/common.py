from pydantic import BaseModel, Field


class FeatureImportanceItem(BaseModel):
    feature: str
    importance: float = Field(ge=0, le=1)
