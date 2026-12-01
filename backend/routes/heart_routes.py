

from datetime import datetime, timezone

from fastapi import APIRouter, Request

from schemas.heart_schema import HeartAssessmentCreate

router = APIRouter(
    prefix="/api/v1/heart",
    tags=["Heart Disease Assessment"]
)


@router.post("/assess")
def create_heart_assessment(
    assessment: HeartAssessmentCreate,
    request: Request
):
    db = request.app.state.db

    assessment_record = {
        "user_id": assessment.user_id,
        "disease": "heart_disease",
        "input_data": assessment.model_dump(exclude={"user_id"}),
        "status": "awaiting_model",
        "prediction_available": False,
        "created_at": datetime.now(timezone.utc)
    }

    result = db.assessments.insert_one(assessment_record)

    return {
        "message": "Heart disease assessment saved successfully.",
        "assessment_id": str(result.inserted_id),
        "disease": "heart_disease",
        "status": "awaiting_model",
        "prediction_available": False,
        "note": (
            "No medical prediction has been generated. "
            "The ML model is not integrated yet."
        )
    }
