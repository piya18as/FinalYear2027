
from typing import Optional

from fastapi import APIRouter, Request

router = APIRouter(
    prefix="/api/v1/history",
    tags=["Assessment History"]
)


@router.get("/")
def get_assessment_history(request: Request, user_id: Optional[str] = None):
    db = request.app.state.db

    query = {"user_id": user_id} if user_id else {}
    records = list(
        db.assessments.find(query).sort("created_at", -1)
    )

    history = []

    for record in records:
        history.append({
            "assessment_id": str(record["_id"]),
            "user_id": record.get("user_id"),
            "disease": record.get("disease"),
            "input_data": record.get("input_data"),
            "status": record.get("status"),
            "prediction_available": record.get(
                "prediction_available", False
            ),
            "result": record.get("result"),
            "created_at": record.get("created_at")
        })

    return {
        "total_assessments": len(history),
        "history": history
    }
