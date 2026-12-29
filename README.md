# 🚀 DayFlow AI v2 — Conversational AI Daily Planning Assistant 

> Transform natural language into intelligent daily plans with AI.

![Python](https://img.shields.io/badge/Python-3.12-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-green)
![AWS](https://img.shields.io/badge/AWS-Elastic_Beanstalk-orange)
![Groq](https://img.shields.io/badge/LLM-Llama--3.3--70B-purple)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## 🎯 Why DayFlow AI?

Managing daily schedules  manually can be time-consuming and frustrating. Traditional to-do list applications require users to constantly rearrange tasks whenever plans change.

**DayFlow AI** solves this by acting as an intelligent conversational planning assistant. Users simply describe their day in natural language, and the AI generates an optimized schedule. Users can continue chatting with the assistant to edit tasks, resolve conflicts, undo changes, and personalize their planning experience without manually editing timelines.

---

# 🌐 Live Demo

### 🚀 AWS Deployment

**Live Application**

http://dayflow-ai-prod.eba-mmmqjcy2.eu-north-1.elasticbeanstalk.com/

---

### 💻 GitHub Repository

https://github.com/Anikett-2310/dayflow-ai

---



# ✨ Features

## 🤖 AI Schedule Generation

Generate optimized daily schedules from natural language.

Example:

```
Wake up at 7 AM
Gym
College from 9 AM to 4 PM
Study DSA
Dinner
Sleep before 11 PM
```

↓

Automatically creates a structured daily timeline.

---

## 💬 Conversational AI Planner

Edit schedules naturally through conversation.

Examples:

- Move gym after dinner
- Add revision at 8 PM
- Remove lunch
- Optimize my schedule
- Reschedule my meeting

---

## 🧠 Planner Memory

Remembers user preferences such as:

- Preferred wake-up time
- Study habits
- Workout routine
- Planning style

to generate smarter schedules over time.

---

## 📅 Multi-Day Planning

Manage schedules for multiple dates independently.

---

## ↩️ Multi-Level Undo

Undo previous AI modifications safely.

---

## ⚠️ Conflict Detection

Automatically detects overlapping tasks before applying schedule changes.

---

## 💾 Persistent Local Storage

Automatically saves:

- Daily schedules
- Planner memory
- Conversation history
- Theme preferences
- Productivity analytics

---

## 📊 Productivity Analytics

Visual dashboard including:

- Category Distribution
- Daily Completion Rate
- Productivity Trends

---

## 🎙️ Voice Task Input

Supports voice-to-text task entry using the Web Speech API.

---

## 🎨 Modern User Interface

- Glassmorphism Design
- Dark / Light Theme
- Responsive Layout
- Mobile Friendly
- Accessibility Improvements

---

# 🏗️ System Architecture

```
                 User
                   │
                   ▼
      HTML • CSS • JavaScript Frontend
                   │
                   ▼
      FastAPI Backend (Python 3.12)
                   │
        ┌──────────┴──────────┐
        ▼                     ▼
   Groq API              Local Storage
(Llama-3.3-70B)     Planner + Memory + Chat
```

---

# 🛠️ Technology Stack

| Layer | Technology |
|--------|------------|
| Frontend | HTML5 |
| Styling | CSS3 |
| Programming Language | JavaScript (ES6) |
| Backend | FastAPI |
| Language | Python 3.12 |
| AI Model | Llama-3.3-70B-Versatile |
| AI API | Groq API |
| Cloud Platform | AWS Elastic Beanstalk |
| Version Control | Git & GitHub |

---

# 📂 Project Structure

```
dayflow-ai/
│
├── backend/
│   ├── app/
│   │   ├── models/
│   │   ├── services/
│   │   └── main.py
│   │
│   ├── static/
│   │   ├── index.html
│   │   ├── app.js
│   │   └── styles.css
│   │
│   ├── requirements.txt
│   ├── Procfile
│   └── runtime.txt
│
├── README.md
└── LICENSE
```

---

# ⚙️ Environment Variables

Create a `.env` file inside the backend directory.

```
GROQ_API_KEY=your_groq_api_key
HOST=0.0.0.0
PORT=8080
```

---

# 🚀 Local Installation

## Clone Repository

```bash
git clone https://github.com/Anikett-2310/dayflow-ai.git

cd dayflow-ai
```

---

## Create Virtual Environment

```bash
cd backend

python -m venv venv
```

### Windows

```bash
.\venv\Scripts\Activate.ps1
```

### Linux / macOS

```bash
source venv/bin/activate
```

---

## Install Dependencies

```bash
pip install -r requirements.txt
```

---

## Run Development Server

```bash
python -m uvicorn app.main:app --reload
```

---

## Open Application

```
http://127.0.0.1:8000
```

---

# ☁️ AWS Deployment

DayFlow AI is deployed using **AWS Elastic Beanstalk**.

Deployment includes:

- FastAPI Backend
- Static Frontend
- Groq AI Integration
- Environment Variable Configuration
- Production Uvicorn Server

---

# 💡 Prompt Engineering

The application uses structured prompt engineering to ensure consistent AI responses.

Prompt strategy includes:

- System Prompts
- User Prompts
- Context Injection
- Planner Memory
- JSON Output Enforcement
- Conversation History Management
- Conflict Detection Instructions

Example Prompt:

```
Wake up at 7 AM
Gym
College 9-4
Study Python
Dinner
Sleep before 11 PM
```

---

# 🚀 Development Journey

### Phase 1

✅ AI Schedule Generation

---

### Phase 2

✅ Modern Responsive UI

---

### Phase 3

✅ Multi-Day Planner

---

### Phase 4

✅ Conversational AI Assistant

---

### Phase 5

✅ Planner Memory

---

### Phase 6

✅ Conflict Detection

---

### Phase 7

✅ Multi-Level Undo

---

### Phase 8

✅ AWS Deployment

---

# 🛣️ Roadmap

### Completed ✅

- AI Schedule Generation
- Conversational Planning
- Planner Memory
- Multi-Day Scheduling
- Undo Support
- Conflict Detection
- Voice Input
- Productivity Analytics
- AWS Deployment
- Responsive UI

### Future Enhancements 🚀

- User Authentication
- Cloud Database
- Google Calendar Sync
- Push Notifications
- Email Reminders
- Mobile App
- Team Collaboration
- AI Productivity Insights

---

# 🎓 Academic Information

**Project Title**

DayFlow AI – Conversational AI Daily Planning Assistant

Developed as an AI-powered productivity application demonstrating the integration of Large Language Models (LLMs), FastAPI, Prompt Engineering, and Cloud Deployment.

---

# 🤝 Contributions

Contributions, feature suggestions, and feedback are always welcome.

If you find this project useful, consider giving it a ⭐ on GitHub.

---

# 📄 License

This project is licensed under the **MIT License**.

© 2026 Aniket Samanta
