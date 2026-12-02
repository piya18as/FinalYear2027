from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel, Field

from schemas.assessment_schema import BaseAssessmentCreate


class HeartAssessmentCreate(BaseAssessmentCreate):
    pass


class HeartAssessmentResult(BaseModel):
    prediction: str
    risk_probability: float = Field(..., ge=0, le=1)
    confidence: Optional[float] = Field(default=None, ge=0, le=1)
    class_probabilities: Optional[dict[str, float]] = None
    explanation: Optional[dict] = None
    imputed_fields: list[str] = Field(default_factory=list)
    model_name: Optional[str] = None


class HeartAssessmentInDB(BaseModel):
    user_id: Optional[str] = None
    input_data: HeartAssessmentCreate
    result: HeartAssessmentResult
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
