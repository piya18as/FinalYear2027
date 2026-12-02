from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator, model_validator


class BaseAssessmentCreate(BaseModel):
    user_id: Optional[str] = None
    age: Optional[float] = Field(default=None, ge=1, le=120)
    sex: Literal["M", "F"]
    weight: float = Field(..., gt=0, le=500)
    height: float = Field(..., gt=0, le=3.0)
    bmi: float = Field(..., gt=0, le=100)
    pregnancy_status: Optional[Literal["Y", "N"]] = None
    abdominal_circumference: float = Field(..., gt=0, le=300)
    blood_pressure: str = Field(
        ...,
        pattern=r"^\s*\d{2,3}\s*/\s*\d{2,3}\s*$",
    )
    total_cholesterol: Optional[float] = Field(default=None, gt=0, le=1000)
    hdl: Optional[float] = Field(default=None, gt=0, le=300)
    fasting_blood_sugar: Optional[float] = Field(default=None, gt=0, le=1000)
    diabetes: Literal["Y", "N"]
    smoking_status: Literal["Y", "N"]
    physical_activity: Literal["Low", "Moderate", "High"]
    family_history_cvd: Literal["Y", "N"]

    @field_validator("blood_pressure")
    @classmethod
    def normalize_blood_pressure(cls, value: str) -> str:
        systolic, diastolic = value.split("/")
        return f"{systolic.strip()}/{diastolic.strip()}"

    @model_validator(mode="after")
    def validate_pregnancy_status(self) -> "BaseAssessmentCreate":
        if self.sex == "F" and self.pregnancy_status is None:
            raise ValueError("pregnancy_status is required when sex is F.")
        if self.sex != "F":
            self.pregnancy_status = None
        return self
