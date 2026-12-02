
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database.connection import (
    connect_to_mongodb,
    close_mongodb_connection
)
from routes.user_routes import router as user_router
from routes.auth_routes import router as auth_router
from routes.diabetes_routes import router as diabetes_router
from routes.heart_routes import router as heart_router
from routes.history_routes import router as history_router
from routes.conversation_routes import router as conversation_router
from services.ml_pipeline import cvd_model_service

# Connect to MongoDB and preload ML models when the application starts
@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.db = connect_to_mongodb()
    try:
        cvd_model_service.load()
    except Exception as exc:
        print(f"Warning: Could not preload CVD model: {exc}")

    yield

    close_mongodb_connection()


# Create FastAPI application
app = FastAPI(
    title="NIVORIX API",
    description=(
        "An Explainable Machine Learning and Generative AI "
        "Based Framework for Multi-Disease Health Risk "
        "Assessment and Personalized Decision Support"
    ),
    version="1.0.0",
    lifespan=lifespan
)


# Allow React frontend to communicate with FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(user_router)
app.include_router(auth_router)
app.include_router(diabetes_router)
app.include_router(heart_router)
app.include_router(history_router)
app.include_router(conversation_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to NIVORIX Backend!",
        "project": "NIVORIX",
        "status": "Running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "NIVORIX API"
    }


@app.get("/api/v1")
def api_information():
    return {
        "message": "NIVORIX API is working successfully",
        "available_modules": [
            "Diabetes Assessment",
            "Heart Disease Assessment",
            "Assessment History",
            "AI Health Assistant"
        ]
    }


@app.get("/database-status")
def database_status():
    try:
        app.state.db.command("ping")

        return {
            "database": "MongoDB",
            "database_name": app.state.db.name,
            "status": "connected"
        }

    except Exception:
        return {
            "database": "MongoDB",
            "status": "disconnected"
        }
