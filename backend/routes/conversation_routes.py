
from datetime import datetime, timezone
from typing import Optional

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Request, HTTPException, status

from schemas.conversation_schema import ConversationCreate, ConversationUpdate

router = APIRouter(
    prefix="/api/v1/conversations",
    tags=["AI Health Assistant"]
)


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_conversation(
    conversation: ConversationCreate,
    request: Request
):
    db = request.app.state.db

    conversation_data = conversation.model_dump()

    result = db.conversations.insert_one(conversation_data)

    return {
        "message": "Conversation saved successfully.",
        "conversation_id": str(result.inserted_id),
        "status": "saved"
    }


@router.put("/{conversation_id}")
def update_conversation(
    conversation_id: str,
    payload: ConversationUpdate,
    request: Request
):
    db = request.app.state.db

    try:
        object_id = ObjectId(conversation_id)
    except InvalidId:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid conversation ID."
        )

    result = db.conversations.update_one(
        {"_id": object_id},
        {
            "$set": {
                "messages": [msg.model_dump() for msg in payload.messages],
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found."
        )

    return {
        "message": "Conversation updated successfully.",
        "conversation_id": conversation_id,
        "status": "updated"
    }


@router.get("/")
def get_conversations(request: Request, user_id: Optional[str] = None):
    db = request.app.state.db

    query = {"user_id": user_id} if user_id else {}
    conversations = list(
        db.conversations.find(query).sort("updated_at", -1)
    )

    results = []

    for conversation in conversations:
        results.append({
            "conversation_id": str(conversation["_id"]),
            "user_id": conversation.get("user_id"),
            "messages": conversation.get("messages", []),
            "created_at": conversation.get("created_at"),
            "updated_at": conversation.get("updated_at")
        })

    return {
        "total_conversations": len(results),
        "conversations": results
    }
