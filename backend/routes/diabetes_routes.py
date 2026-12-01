

from datetime import datetime, timezone

from fastapi import APIRouter, Request

from schemas.diabetes_schema import DiabetesAssessmentCreate

router = APIRouter(
    prefix="/api/v1/diabetes",
    tags=["Diabetes Assessment"]
)


@router.post("/assess")
def create_diabetes_assessment(
    assessment: DiabetesAssessmentCreate,
    request: Request
):
    db = request.app.state.db

    assessment_record = {
        "user_id": assessment.user_id,
        "disease": "diabetes",
        "input_data": assessment.model_dump(exclude={"user_id"}),
        "status": "awaiting_model",
        "prediction_available": False,
        "created_at": datetime.now(timezone.utc)
    }

    result = db.assessments.insert_one(assessment_record)

    return {
        "message": "Diabetes assessment saved successfully.",
        "assessment_id": str(result.inserted_id),
        "disease": "diabetes",
        "status": "awaiting_model",
        "prediction_available": False,
        "note": (
            "No medical prediction has been generated. "
            "The ML model is not integrated yet."
        )
    }
