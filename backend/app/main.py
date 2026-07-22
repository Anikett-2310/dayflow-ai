import os
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware

from app.models.schedule import ScheduleRequest
from app.services.groq_service import generate_schedule

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(
    title="DayFlow AI API",
    description="AI-powered daily planner that converts natural language tasks into optimized timelines.",
    version="1.0.0"
)

cors_origins_str = os.getenv("CORS_ORIGINS", "*")
cors_origins = [origin.strip() for origin in cors_origins_str.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins if cors_origins else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

@app.get("/")
async def home():
    index_file = STATIC_DIR / "index.html"
    if index_file.exists():
        return FileResponse(str(index_file))
    return {"status": "running", "message": "DayFlow AI Backend 🚀"}

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "DayFlow AI API"}

@app.post("/api/generate-plan")
def generate_plan_api(request: ScheduleRequest):
    if not request.tasks or not request.tasks.strip():
        raise HTTPException(status_code=400, detail="Tasks cannot be empty.")
    return generate_schedule(request.tasks)

