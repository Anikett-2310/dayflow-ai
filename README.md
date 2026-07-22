# DayFlow AI / DayFlow Pro 🚀 — Premium AI Productivity Assistant & Daily Planner

DayFlow AI is a high-performance, AI-powered productivity assistant that transforms unstructured natural language task notes into optimized, category-coded daily timelines using **Groq AI** (`llama-3.3-70b-versatile`) and **FastAPI**.

Designed with a modern, glassmorphic UI inspired by **Linear**, **Motion**, **Vercel**, and **Apple**, DayFlow AI helps users master their workday with intelligent task categorization, real-time streaming updates, voice task dictation, subtask checklists, and HTML5 Canvas analytics.

---

## 🌟 Key Features

- ⚡ **Real-Time Progressive Streaming**: Streams AI timeline cards onto the visual timeline token-by-token with typing indicator animation and live status feedback.
- 🛑 **Cancel Generation (`AbortController`)**: One-click stream cancellation that stops generation cleanly while retaining all task cards rendered up to that point.
- 🎨 **SaaS Glassmorphic UI**: Dark & Light mode toggle with ambient background glow, floating cards, micro-badges (Priority, Energy, Duration, Break), and category tags.
- 📊 **Dual HTML5 Canvas Analytics**:
  - **Category Hours Pie/Donut Chart**: High-DPI Donut chart visualizing time allocation per category (`work`, `study`, `health`, `personal`, `leisure`).
  - **7-Day Completion Trend Bar Chart**: Historical completion score bar chart.
- 📅 **Calendar Integrations**:
  - **Google Calendar Launcher**: One-click web integration.
  - **iCal Export**: Downloadable `.ics` calendar files for Apple Calendar, Outlook, and desktop clients.
- 🎙️ **Voice Task Dictation**: Web Speech API dictation to convert spoken tasks into structured prompts.
- 📋 **Interactive Subtask Checklist**: Expandable task cards with interactive subtask checkboxes saved to `localStorage`.
- 💾 **LocalStorage Persistence**: Auto-saves schedules, prompt history, themes, and daily productivity scores.
- 🐳 **Docker & AWS Ready**: Production containerized with `python:3.12-slim` and Uvicorn.

---

## 🏗️ Architecture & Tech Stack

```
                     ┌────────────────────────┐
                     │   User Browser (UI)    │
                     │  HTML5 + CSS3 + ES6 JS │
                     └───────────┬────────────┘
                                 │
              POST /api/generate-plan-stream (SSE)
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
                     │ (llama-3.3-70b-versatile)
                     └────────────────────────┘
```

- **Backend**: FastAPI (Python 3.12), Uvicorn ASGI Server, Pydantic, `groq` SDK
- **Frontend**: Vanilla HTML5, Vanilla CSS3 (Glassmorphism, Dark/Light Themes), JavaScript (ES6 Fetch API, Web Speech API, LocalStorage)
- **AI Model**: Groq Llama 3.3 70B Versatile
- **DevOps**: Docker, Docker Compose, AWS App Runner / Elastic Beanstalk / ECS Fargate compatible

---

## ⚙️ Environment Variables

Create a `backend/.env` file based on `backend/.env.example`:

| Environment Variable | Required | Description | Default |
| :--- | :--- | :--- | :--- |
| `GROQ_API_KEY` | **Yes** | API Key from [Groq Console](https://console.groq.com/) | `None` |
| `PORT` | No | Server listening port | `8080` |
| `HOST` | No | Server listening host address | `0.0.0.0` |
| `CORS_ORIGINS` | No | Allowed CORS origins (comma-separated) | `*` |

---

## 🚀 Local Installation & Execution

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
   PORT=8080
   HOST=0.0.0.0
   ```

5. **Start the FastAPI Dev Server**:
   ```bash
   uvicorn app.main:app --reload --port 8080
   ```

6. **Access Application**:
   - Web App UI: [http://localhost:8080](http://localhost:8080)
   - Health Check Endpoint: [http://localhost:8080/health](http://localhost:8080/health)
   - Swagger API Docs: [http://localhost:8080/docs](http://localhost:8080/docs)

---

## 🐳 Docker Deployment Instructions

### 1. Build Docker Image Locally

From the root directory:
```bash
docker build -t dayflow-ai:latest .
```

### 2. Run Container

```bash
docker run -d -p 8080:8080 -e GROQ_API_KEY="gsk_your_groq_api_key_here" --name dayflow_app dayflow-ai:latest
```

Open [http://localhost:8080](http://localhost:8080) in your browser.

### 3. Run with Docker Compose

```bash
docker-compose up -d --build
```

---

## ☁️ AWS Deployment Instructions

### Option 1: AWS App Runner (Recommended)

1. Push your repository to GitHub or push the Docker image to **AWS ECR (Elastic Container Registry)**.
2. In AWS Console, navigate to **AWS App Runner**.
3. Create Service -> Select **Source Code Repository** (or ECR Container image).
4. Configure Build:
   - Port: `8080`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port 8080`
5. Set Environment Variables under Configuration:
   - `GROQ_API_KEY`: `gsk_your_groq_api_key`
   - `CORS_ORIGINS`: `*`
   - `PORT`: `8080`
6. Click **Deploy**. App Runner will provide an auto-scaling SSL URL (`https://xxxx.awsapprunner.com`).

### Option 2: AWS Elastic Beanstalk (Docker Platform)

1. Ensure `Procfile` and `Dockerfile` are present in the root directory.
2. Run AWS EB CLI:
   ```bash
   eb init -p docker dayflow-ai
   eb create dayflow-env
   eb setenv GROQ_API_KEY="gsk_your_groq_api_key" PORT="8080"
   ```

---

## 📄 License

MIT License &copy; 2026 DayFlow AI

