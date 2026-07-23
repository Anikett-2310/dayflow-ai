import os
import logging
from pathlib import Path
from dotenv import load_dotenv

# 1. Correct Path: Points directly to backend/.env
# app/main.py -> parent is app/ -> parent.parent is backend/
BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(dotenv_path=BACKEND_DIR / ".env")

# 2. Verify key
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

if not GROQ_API_KEY:
    print("⚠️ WARNING: GROQ_API_KEY is not set in backend/.env!")
else:
    print("✅ GROQ_API_KEY successfully loaded.")

from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.models.schedule import ScheduleRequest, EditScheduleRequest, ChatRequest
from app.services.groq_service import generate_schedule, generate_schedule_stream, modify_schedule, conversational_chat

# Production Logging Configuration
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("dayflow.api")

STATIC_DIR = BACKEND_DIR / "static"

app = FastAPI(
    title="DayFlow AI API",
    description="AI-powered daily planner that converts natural language tasks into optimized timelines.",
    version="1.0.0"
)

# GZip Compression Middleware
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

@app.post("/api/edit-plan")
def edit_plan_api(request: EditScheduleRequest):
    if not request.instruction or not request.instruction.strip():
        raise HTTPException(status_code=400, detail="Instruction cannot be empty.")
    return modify_schedule(
        instruction=request.instruction,
        current_schedule=request.current_schedule,
        selected_date=request.selected_date
    )

@app.post("/api/chat")
def chat_api(request: ChatRequest):
    try:
        if not request.message or not request.message.strip():
            raise HTTPException(status_code=400, detail="Message cannot be empty.")
        return conversational_chat(
            message=request.message,
            selected_date=request.selected_date,
            current_schedule=request.current_schedule,
            chat_history=request.chat_history,
            planner_memory=request.planner_memory
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unhandled exception in /api/chat: {str(e)}", exc_info=True)
        return {
            "reply": f"Sorry, I encountered an issue processing that: {str(e)}",
            "intent": "chat",
            "confidence": 0.0,
            "modifications": [],
            "suggestions": [],
            "conflicts": [],
            "error": str(e)
        }



if __name__ == "__main__":
    # pyrefly: ignore [missing-import]
    import uvicorn
    port = int(os.getenv("PORT", 8080))
    host = os.getenv("HOST", "0.0.0.0")
    uvicorn.run("app.main:app", host=host, port=port)



