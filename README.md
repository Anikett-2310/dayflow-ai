# DayFlow AI 🚀 — AI-Powered Productivity Assistant

DayFlow AI is an AI-powered daily planning assistant that transforms unstructured natural-language task descriptions into organized, category-based daily schedules.

Powered by **Groq AI (`openai/gpt-oss-120b`)** and **FastAPI**, DayFlow AI helps users plan their day, manage tasks, identify scheduling conflicts, and improve productivity through an interactive planning experience.

The application features a modern glassmorphic interface inspired by Linear, Motion, Vercel, and Apple, with dark and light themes, conversational planning, task checklists, voice input, and productivity analytics.

---

## 🌟 Key Features

- ⚡ **AI-Powered Schedule Generation:** Convert natural-language descriptions into structured daily timelines.
- 💬 **Conversational Planning:** Modify schedules and request changes using natural-language instructions.
- 🔄 **Server-Sent Events (SSE):** Receive schedule-generation updates through a streaming API.
- 🛑 **Generation Cancellation:** Uses `AbortController` to cancel ongoing requests.
- 🧠 **Planner Memory:** Retains relevant planning context to support conversational interactions.
- 📅 **Multi-Day Planning:** Generate and manage schedules across multiple days.
- ⚠️ **Conflict Detection:** Identify overlapping tasks and scheduling conflicts.
- 🎨 **Glassmorphic Interface:** Modern dark and light themes, ambient backgrounds, task cards, priority indicators, and category badges.
- 📊 **Productivity Analytics:** Visualize category-based time allocation and historical completion trends.
- 🎙️ **Voice Input:** Use the Web Speech API to dictate planning instructions.
- 📋 **Interactive Subtasks:** Expand task cards and manage individual checklist items.
- 💾 **LocalStorage Persistence:** Save schedules, preferences, themes, and planning history in the browser.
- 📆 **Calendar Integration:** Google Calendar launcher and downloadable iCalendar (`.ics`) exports.
- ↩️ **Undo Support:** Reverse supported planning changes.

---

## 🏗️ Architecture & Tech Stack

```text
              User Browser
                   |
          HTML5 + CSS3 + JavaScript
                   |
                   | HTTP / SSE
                   v
             FastAPI Backend
             Python 3.12+
                   |
                   v
              Groq AI API
          openai/gpt-oss-120b
                   |
                   v
          Structured AI Responses
                   |
                   v
          Interactive Daily Planner
```

### Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Python 3.12+, FastAPI |
| AI Provider | Groq API |
| AI Model | `openai/gpt-oss-120b` |
| API Communication | REST API, Server-Sent Events |
| Validation | Pydantic |
| Persistence | Browser LocalStorage |
| Voice Input | Web Speech API |
| Analytics | HTML5 Canvas |
| Deployment | Vercel |
| Version Control | Git & GitHub |

---

## 📁 Project Structure

```text
dayflow-ai/
│
├── api/
│   └── index.py
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   └── services/
│   │       └── groq_service.py
│   │
│   ├── static/
│   │   ├── index.html
│   │   ├── app.js
│   │   └── styles.css
│   │
│   └── requirements.txt
│
├── requirements.txt
├── vercel.json
├── .vercelignore
└── README.md
```

---

## ⚙️ Environment Variables

DayFlow AI requires a Groq API key to communicate with the AI model.

| Variable | Required | Description |
|---|---|---|
| `GROQ_API_KEY` | Yes | API key generated from Groq Console |
| `PORT` | No | Local server port |
| `HOST` | No | Local server host |
| `CORS_ORIGINS` | No | Allowed CORS origins |

**Important:** Never commit API keys or `.env` files to GitHub.

### Local Environment Configuration

Create a `.env` file inside the `backend/` directory:

```env
GROQ_API_KEY=your_groq_api_key
PORT=8080
HOST=0.0.0.0
```

---

## 🚀 Local Installation & Execution

### Prerequisites

- Python 3.12+
- Git
- A Groq API key

### 1. Clone the Repository

```bash
git clone https://github.com/Anikett-2310/dayflow-ai.git
cd dayflow-ai
```

### 2. Create a Virtual Environment

```bash
cd backend
python -m venv venv
```

Activate it on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

On macOS/Linux:

```bash
source venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create `backend/.env` and add your Groq API key.

### 5. Start the Application

From the `backend/` directory:

```bash
uvicorn app.main:app --reload --port 8080
```

### 6. Access the Application

| Resource | URL |
|---|---|
| Web Application | http://localhost:8080 |
| Health Check | http://localhost:8080/health |
| API Documentation | http://localhost:8080/docs |

---

## ☁️ Vercel Deployment

DayFlow AI supports deployment through Vercel using its Python serverless runtime and FastAPI application.

### Deployment Configuration

The repository includes:

- `api/index.py` — Vercel entry point for the FastAPI application.
- `requirements.txt` — Root-level dependency configuration.
- `vercel.json` — Deployment routing and function configuration.
- `.vercelignore` — Excludes unnecessary files from deployment.

### Deployment Steps

1. Push the project to GitHub.
2. Import the repository into [Vercel](https://vercel.com/).
3. Set the project root directory to `./`.
4. Configure the project environment variable:

   ```env
   GROQ_API_KEY=your_groq_api_key
   ```

5. Add the variable to the Production and Preview environments as required.
6. Deploy the application.
7. Verify the application and API endpoints.

### Git Deployment

The deployment configuration is maintained on the `vercel-deployment` branch.

```bash
git checkout vercel-deployment
git pull origin vercel-deployment
```

Push future deployment changes to that branch:

```bash
git add .
git commit -m "Update application"
git push origin vercel-deployment
```

Vercel can automatically create production deployments when commits are pushed to the configured production branch.

---

## 🐳 Docker Deployment

DayFlow AI also retains Docker support for container-based local deployments.

### Build the Docker Image

From the repository root:

```bash
docker build -t dayflow-ai:latest .
```

### Run the Container

```bash
docker run -d \
  -p 8080:8080 \
  -e GROQ_API_KEY="your_groq_api_key" \
  --name dayflow-app \
  dayflow-ai:latest
```

Open:

```text
http://localhost:8080
```

---

## 🔐 Security & Configuration

- Store API credentials in environment variables.
- Never expose Groq API keys in frontend JavaScript.
- Keep `.env` files out of version control.
- Validate incoming API requests through Pydantic models.
- Configure allowed origins appropriately when exposing the API to external clients.

---

## 🔮 Future Enhancements

- Google Calendar two-way synchronization.
- Cloud-based user accounts and schedule synchronization.
- Collaborative planning and shared schedules.
- Advanced AI-based productivity recommendations.
- Mobile application support.
- Personalized productivity insights and reporting.

---

## 📄 License

MIT License © 2026 DayFlow AI

---

**Built with Python, FastAPI, JavaScript, and Groq AI.**

**GitHub:** [Anikett-2310/dayflow-ai](https://github.com/Anikett-2310/dayflow-ai)
