
from fastapi import APIRouter, HTTPException, Request, status
from datetime import datetime, timezone

from schemas.user_schema import UserCreate, UserResponse
from utils.security import hash_password

router = APIRouter(
    prefix="/api/v1/users",
    tags=["Users"]
)


@router.post(
    "/",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def create_user(user: UserCreate, request: Request):

    db = request.app.state.db

    # Check whether the email is already registered
    existing_user = db.users.find_one({"email": user.email})

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered."
        )

    # Store a temporary placeholder until password hashing is implemented
    user_data = {
    "name": user.name,
    "email": str(user.email),
    "password_hash": hash_password(user.password),
    "created_at": datetime.now(timezone.utc)
}
    result = db.users.insert_one(user_data)

    return UserResponse(
        id=str(result.inserted_id),
        name=user_data["name"],
        email=user_data["email"],
        created_at=user_data["created_at"]
    )


@router.get("/")
def get_users(request: Request):

    db = request.app.state.db

    users = list(
        db.users.find(
            {},
            {"password_hash": 0}
        )
    )

    for user in users:
        user["_id"] = str(user["_id"])
        user["id"] = user.pop("_id")

    return {
        "total_users": len(users),
        "users": users
    }
