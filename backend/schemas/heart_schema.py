from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel, Field

from schemas.assessment_schema import BaseAssessmentCreate


class HeartAssessmentCreate(BaseAssessmentCreate):
    pass


class HeartAssessmentResult(BaseModel):
    prediction: str
    risk_probability: float = Field(..., ge=0, le=1)
    explanation: Optional[dict] = None


class HeartAssessmentInDB(BaseModel):
    user_id: Optional[str] = None
    input_data: HeartAssessmentCreate
    result: HeartAssessmentResult
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
