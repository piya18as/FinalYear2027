
from fastapi import APIRouter, HTTPException, Request, status

from schemas.auth_schema import UserLogin, LoginResponse
from utils.security import verify_password


router = APIRouter(
    prefix="/api/v1/auth",
    tags=["Authentication"]
)


@router.post(
    "/login",
    response_model=LoginResponse
)
def login_user(credentials: UserLogin, request: Request):

    db = request.app.state.db

    # Find the registered user by email
    user = db.users.find_one({
        "email": str(credentials.email)
    })

    # Reject unknown email addresses
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    # Verify the submitted password
    if not user.get("password_hash") or not verify_password(
        credentials.password,
        user["password_hash"]
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    # Return successful login information
    return LoginResponse(
        message="Login successful!",
        user_id=str(user["_id"]),
        name=user["name"],
        email=user["email"]
    )
