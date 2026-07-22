import os
import logging
from pathlib import Path
from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.models.schedule import ScheduleRequest
from app.services.groq_service import generate_schedule, generate_schedule_stream

# Production Logging Configuration
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("dayflow.api")

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(
    title="DayFlow AI API",
    description="AI-powered daily planner that converts natural language tasks into optimized timelines.",
    version="1.0.0"
)

# GZip Compression Middleware (Compress responses >= 1000 bytes)
app.add_middleware(GZipMiddleware, minimum_size=1000)

cors_origins_str = os.getenv("CORS_ORIGINS", "*")
cors_origins = [origin.strip() for origin in cors_origins_str.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins if cors_origins else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security Headers & Caching Middleware
@app.middleware("http")
async def add_security_and_cache_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"

    # Static asset caching
    if request.url.path.startswith("/static/"):
        response.headers["Cache-Control"] = "public, max-age=86400"
    elif request.url.path == "/":
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"

    return response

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
    return {"status": "healthy", "service": "DayFlow AI"}

@app.post("/api/generate-plan")
def generate_plan_api(request: ScheduleRequest):
    if not request.tasks or not request.tasks.strip():
        raise HTTPException(status_code=400, detail="Tasks cannot be empty.")
    return generate_schedule(request.tasks)

@app.post("/api/generate-plan-stream")
def generate_plan_stream_api(request: ScheduleRequest):
    if not request.tasks or not request.tasks.strip():
        raise HTTPException(status_code=400, detail="Tasks cannot be empty.")
    return StreamingResponse(
        generate_schedule_stream(request.tasks),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8080))
    host = os.getenv("HOST", "0.0.0.0")
    uvicorn.run("app.main:app", host=host, port=port)



