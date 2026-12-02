

from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request

from schemas.heart_schema import HeartAssessmentCreate
from services.ml_pipeline import cvd_model_service

router = APIRouter(
    prefix="/api/v1/heart",
    tags=["Heart Disease Assessment"]
)


@router.post("/predict")
def predict_heart_risk(assessment: HeartAssessmentCreate):
    """Run heart disease (CVD) ML prediction without persisting to MongoDB."""
    try:
        result = cvd_model_service.predict(assessment.model_dump(exclude={"user_id"}))
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {exc}") from exc

    return {
        "disease": "heart_disease",
        "prediction_available": True,
        "result": result,
    }


@router.post("/assess")
def create_heart_assessment(
    assessment: HeartAssessmentCreate,
    request: Request
):
    db = request.app.state.db
    input_data = assessment.model_dump(exclude={"user_id"})

    try:
        prediction_result = cvd_model_service.predict(input_data)
        status = "completed"
        prediction_available = True
        note = (
            f"Predicted CVD risk level: {prediction_result['prediction']} "
            f"(model: {prediction_result['model_name']})."
        )
        if prediction_result.get("imputed_fields"):
            imputed = ", ".join(prediction_result["imputed_fields"])
            note += f" Optional lab/demographic fields imputed with training medians: {imputed}."
    except Exception as exc:
        prediction_result = None
        status = "awaiting_model"
        prediction_available = False
        note = f"Assessment saved, but ML prediction could not be generated: {exc}"

    assessment_record = {
        "user_id": assessment.user_id,
        "disease": "heart_disease",
        "input_data": input_data,
        "status": status,
        "prediction_available": prediction_available,
        "result": prediction_result,
        "created_at": datetime.now(timezone.utc)
    }

    result = db.assessments.insert_one(assessment_record)

    return {
        "message": (
            "Heart disease assessment completed successfully."
            if prediction_available
            else "Heart disease assessment saved successfully."
        ),
        "assessment_id": str(result.inserted_id),
        "disease": "heart_disease",
        "status": status,
        "prediction_available": prediction_available,
        "result": prediction_result,
        "note": note,
    }
