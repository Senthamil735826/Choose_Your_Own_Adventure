# StoryVerse — Choose Your Own Adventure

An AI-powered interactive storytelling platform built with **React + Vite**, **FastAPI**, **SQLAlchemy**, and **Google Gemini** (via LangChain). Players configure personalized adventures—genre, theme, protagonist, personality, setting, and difficulty—and shape the narrative through branching choices and multiple endings.

## Features

- **Landing Page & Genre Discovery:** Hero section, featured story categories, and step-by-step walkthrough.
- **Custom Story Generator:** Configure title, genre, theme, character name & personality, environment, difficulty, and custom instructions.
- **Asynchronous AI Generation:** FastAPI `BackgroundTasks` + job polling (`POST /api/stories/create` & `GET /api/jobs/{job_id}`) with duplicate-submission protection.
- **Interactive Gameplay & Persistence:** Choice-based branching scenes, dynamic continuation support, chapter progress, story history timeline, winning/losing endings, and restart/delete controls.
- **Story Library:** Browse, resume, or delete saved adventures.

## Technology Stack

- **Frontend:** React 19, Vite, React Router, Axios, CSS3
- **Backend:** Python 3.11+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy
- **AI:** Google Gemini (`langchain-google-genai`)
- **Database:** SQLite (local development) / PostgreSQL (production)

## Folder Structure

```text
Choose_Your_Own_Adventure/
├── backend/
│   ├── core/          # Config, Gemini prompts, Pydantic LLM models, StoryGenerator
│   ├── db/            # SQLAlchemy engine, session, safe column migrations
│   ├── models/        # Story, StoryNode, StoryHistory, StoryJob ORM models
│   ├── routers/       # FastAPI routes (/api/stories, /api/jobs)
│   ├── schemas/       # Request & response Pydantic schemas
│   ├── tests/         # API & database lifecycle tests
│   ├── main.py        # FastAPI entrypoint
│   └── requirements.txt
├── frontend/
│   ├── public/        # Logos, icons, media assets
│   ├── src/
│   │   ├── components/ # LandingPage, StoryGenerator, ThemeInput, StoryLoader, StoryGame, StoryLibrary, LoadingStatus
│   │   ├── util.js    # Centralized Axios API client
│   │   ├── App.jsx    # Router, navbar, footer
│   │   └── App.css
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Local Setup (Windows PowerShell)

### 1. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create `backend/.env`:

```env
DATABASE_URL=sqlite:///./.database.db
GEMINI_API_KEY=your_google_ai_studio_api_key
GEMINI_MODEL=gemini-2.5-flash
ALLOWED_ORIGINS=http://localhost:5173
API_PREFIX=/api
```

Start the backend server:

```powershell
.\.venv\Scripts\python.exe main.py
```

Backend runs at `http://localhost:8000` (Swagger docs at `http://localhost:8000/docs`).

### 2. Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173/Choose_Your_Own_Adventure/`.

## Running Tests & Build

Backend unit & API tests:

```powershell
cd backend
.\.venv\Scripts\python.exe -m unittest tests/test_api.py -v
```

Frontend production build & lint:

```powershell
cd frontend
npm run build
npm run lint
```

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Health check |
| `POST` | `/api/stories/create` | Create an async story generation job |
| `GET` | `/api/jobs/{job_id}` | Poll generation job status |
| `GET` | `/api/stories` | List saved stories |
| `GET` | `/api/stories/{id}/complete` | Retrieve full story tree, metadata, and history |
| `POST` | `/api/stories/{id}/choose` | Record a choice and advance (or dynamically continue) |
| `POST` | `/api/stories/{id}/restart` | Reset story progress and history to the opening scene |
| `DELETE` | `/api/stories/{id}` | Delete a story |

## Deployment

### Frontend (Vercel)
- **Root Directory:** `frontend`
- **Framework Preset:** Vite
- **Install Command:** `npm install`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:** `VITE_API_URL=https://your-render-backend.onrender.com`

### Backend (Render)
- **Root Directory:** `backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Environment Variables:**
  - `GEMINI_API_KEY=your_google_ai_studio_api_key`
  - `GEMINI_MODEL=gemini-2.5-flash`
  - `DATABASE_URL=your_postgresql_connection_string`
  - `ALLOWED_ORIGINS=https://your-vercel-app.vercel.app`
  - `API_PREFIX=/api`
