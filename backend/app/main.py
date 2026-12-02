
import os
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from ai.rag.chat import ask_question

from app.database import engine, Base

# Import every model before create_all()
from app.models.users import User
from app.models.patients import Patient
from app.models.doctors import Doctor
from app.models.appointments import Appointment
from app.models.notifications import Notification
from app.models.feedback import Feedback

# API routers
from app.api.auth import router as auth_router
from app.api.medical_records import router as medical_records_router
from app.api.patients import router as patients_router
from app.api.management import router as management_router
from app.api.video_consultation import router as video_router

app = FastAPI(
    title="MediCare AI",
    description="AI-powered healthcare assistance platform",
    version="1.0.0"
)

allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]
extra_origins = os.getenv("FRONTEND_URL", "")
for origin in extra_origins.split(","):
    cleaned = origin.strip().rstrip("/")
    if cleaned and cleaned not in allowed_origins:
        allowed_origins.append(cleaned)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=r"https://.*\.(onrender\.com|vercel\.app|netlify\.app|ngrok(-free)?\.(app|dev|io))",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    question: str


@app.on_event("startup")
def create_database_tables():
    Base.metadata.create_all(bind=engine)


@app.get("/")
def home():
    return {
        "message": "Welcome to MediCare AI",
        "status": "Running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "MediCare AI Backend"
    }


@app.post("/chat")
def chat(request: ChatRequest):
    answer = ask_question(request.question)

    return {
        "question": request.question,
        "answer": answer
    }


# Register API routers
app.include_router(auth_router)
app.include_router(patients_router)
app.include_router(medical_records_router)
app.include_router(management_router)
app.include_router(video_router)
