# DayFlow AI 🚀 — Smart Daily Planner & Timeline Generator

DayFlow AI is a high-performance, AI-powered daily planning application that transforms unstructured natural language task notes into an optimized, category-coded daily timeline using **Groq AI** (`llama-3.3-70b-versatile`) and **FastAPI**.

Designed with a modern, glassmorphic UI inspired by **Linear**, **OpenAI**, **Vercel**, and **Apple**, DayFlow AI helps users master their time with intelligent task categorization and local persistence.

---

## 🌟 Features

- ⚡ **Instant AI Schedule Generation**: Converts free-form text into structured hourly timelines.
- 🎨 **Modern Premium Design**: Dark mode glassmorphic interface with ambient glow highlights and micro-interactions.
- 💾 **LocalStorage Persistence**: Auto-saves generated plans and task prompts to restore seamlessly across refreshes.
- 🏷️ **Category Auto-Tagging**: Tags items into `work`, `study`, `health`, `personal`, and `leisure`.
- 🔍 **Interactive Category Filtering**: Client-side pill filters to focus on specific categories instantly.
- 📋 **One-Click Clipboard Copy**: Export formatted schedules cleanly to plain text or notes apps.
- 🗑️ **Schedule Reset**: One-click schedule clearing and input reset.
- 🐳 **Docker Ready**: Production containerized with `python:3.12-slim` and Uvicorn.
- ☁️ **AWS Ready**: Production environment variables and cloud deployment configurations.

---

## 🏗️ Architecture & Tech Stack

```
                     ┌────────────────────────┐
                     │   User Browser (UI)    │
                     │  HTML5 + CSS3 + ES6 JS │
                     └───────────┬────────────┘
                                 │
                 POST /api/generate-plan (JSON)
                                 │
                                 ▼
                     ┌────────────────────────┐
                     │   FastAPI Web Server   │
                     │   (Python 3.12 + ASGI) │
                     └───────────┬────────────┘
                                 │
                                 ▼
                     ┌────────────────────────┐
                     │    Groq AI Service     │
                     │ (llama-3.3-70b-model)  │
                     └────────────────────────┘
```

- **Backend**: FastAPI (Python 3.12), Uvicorn ASGI Server, Pydantic, `groq` SDK
- **Frontend**: Vanilla HTML5, Vanilla CSS3 (Glassmorphism & CSS Grid/Flexbox), JavaScript (Fetch API & LocalStorage)
- **AI Model**: Groq Llama 3.3 70B Versatile
- **DevOps**: Docker, Docker Compose, AWS App Runner / ECS compatible

---

## 📁 Folder Structure

```
dayflow-ai/
├── Dockerfile                   # Production Multi-stage / Slim Dockerfile
├── .dockerignore                # Docker build context exclusion rules
├── docker-compose.yml           # Docker Compose orchestration file
├── README.md                    # Complete project documentation
└── backend/
    ├── .env                     # Local environment variables (API Key)
    ├── .env.example             # Template for production environment variables
    ├── requirements.txt         # Python dependencies
    ├── app/
    │   ├── main.py              # FastAPI application entrypoint & static mounting
    │   ├── models/
    │   │   └── schedule.py      # Pydantic request model
    │   └── services/
    │       └── groq_service.py  # Groq API integration & JSON parser
    └── static/
        ├── index.html           # Main HTML document with glassmorphism layout
        ├── styles.css           # Design tokens, dark mode, animations & category styles
        └── app.js               # Frontend controller & LocalStorage logic
```

---

## ⚙️ Environment Variables

Create a `backend/.env` file based on `backend/.env.example`:

| Environment Variable | Required | Description | Default |
| :--- | :--- | :--- | :--- |
| `GROQ_API_KEY` | **Yes** | API Key from [Groq Console](https://console.groq.com/) | `None` |
| `PORT` | No | Server listening port | `8000` |
| `HOST` | No | Server listening host address | `0.0.0.0` |
| `CORS_ORIGINS` | No | Allowed CORS origins (comma-separated) | `*` |

---

## 🚀 Local Installation & Running

### Prerequisites
- Python 3.12+ installed
- Groq API Key

### Setup Instructions

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/dayflow-ai.git
   cd dayflow-ai
   ```

2. **Set up Python Virtual Environment**:
   ```bash
   cd backend
   python -m venv venv
   
   # Windows (PowerShell)
   .\venv\Scripts\Activate.ps1
   
   # macOS / Linux
   source venv/bin/activate
   ```

3. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure Environment Variables**:
   Create `backend/.env`:
   ```env
   GROQ_API_KEY=gsk_your_actual_groq_api_key_here
   ```

5. **Start the FastAPI Dev Server**:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

6. **Access Application**:
   - Web App UI: [http://localhost:8000](http://localhost:8000)
   - Interactive Swagger API Docs: [http://localhost:8000/docs](http://localhost:8000/docs)
   - Health Check: [http://localhost:8000/health](http://localhost:8000/health)

---

## 📡 API Documentation

### Generate Schedule Endpoint

- **URL**: `/api/generate-plan`
- **Method**: `POST`
- **Headers**: `Content-Type: application/json`

#### Request Body
```json
{
  "tasks": "Wake up at 7 AM, 30 min meditation, deep work on project presentation until noon, gym at 5 PM, read for 30 mins"
}
```

#### Response (200 OK)
```json
{
  "plan": [
    {
      "time": "07:00 AM",
      "task": "Wake up and meditate",
      "category": "personal"
    },
    {
      "time": "09:00 AM",
      "task": "Deep work on project presentation",
      "category": "work"
    },
    {
      "time": "05:00 PM",
      "task": "Gym workout session",
      "category": "health"
    },
    {
      "time": "10:00 PM",
      "task": "Read for 30 minutes before sleep",
      "category": "study"
    }
  ]
}
```

---

## 🐳 Docker Deployment Instructions

### 1. Build Docker Image Locally

From the root directory:
```bash
docker build -t dayflow-ai:latest .
```

### 2. Run Container

```bash
docker run -d -p 80:80 -e GROQ_API_KEY="gsk_your_groq_api_key_here" --name dayflow_app dayflow-ai:latest
```

Open [http://localhost](http://localhost) in your browser.

### 3. Run with Docker Compose

```bash
docker-compose up -d --build
```

---

## ☁️ AWS Deployment Instructions

### Option 1: AWS App Runner (Recommended for Fast Deployment)

1. Push your code to GitHub or push the Docker image to **AWS ECR (Elastic Container Registry)**.
2. In AWS Console, navigate to **AWS App Runner**.
3. Create Service -> Select **Source Code Repository** (or ECR Container image).
4. Configure Build:
   - Port: `80`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port 80`
5. Set Environment Variables under Configuration:
   - `GROQ_API_KEY`: `gsk_your_groq_api_key`
   - `CORS_ORIGINS`: `*`
6. Click **Deploy**. App Runner will provide an auto-scaling SSL URL (`https://xxxx.awsapprunner.com`).

### Option 2: AWS ECS (Elastic Container Service) with Fargate

1. Build & Push Image to AWS ECR:
   ```bash
   aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com
   docker tag dayflow-ai:latest <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/dayflow-ai:latest
   docker push <ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/dayflow-ai:latest
   ```
2. Create ECS Task Definition (Fargate, 0.5 vCPU, 1 GB RAM).
3. Add `GROQ_API_KEY` to AWS Secrets Manager / Parameter Store and reference it in container definitions.
4. Launch ECS Service with Application Load Balancer (ALB).

---

## 🔮 Future Roadmap

- 🗓️ **Google Calendar & iCal Export**: Export generated timeline directly into `.ics` format.
- 🔔 **Sub-task Checklists**: Toggle task completion status and track daily productivity score.
- 🎙️ **Voice Task Input**: Web Speech API integration for instant voice prompt scheduling.
- 📊 **Productivity Analytics**: Visual breakdown of time spent per category.

---

## 📄 License

MIT License &copy; 2026 DayFlow AI
