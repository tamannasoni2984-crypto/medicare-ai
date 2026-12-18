<img width="959" height="416" alt="image" src="https://github.com/user-attachments/assets/e3959a32-3041-4e6a-9971-5c8856170436" /># MediCare AI

**MediCare AI** is a full-stack Hospital Management, AI Healthcare Education Assistant, and Telehealth platform featuring role-separated portals for **Patients**, **Doctors**, and **Administrators**.

---

## Key Features

### 1. Role-Isolated Portals & Authentication
- **Split-Hero Portal Login**: Dedicated **Patient Login** (with patient self-registration) and **Doctor Login** (restricted exclusively to administrator-verified doctor accounts) plus a dedicated **Admin Portal (`/admin`)**.
- **JWT & Argon2 Security**: Role-based authentication via `/auth/login` with portal enforcement, 6-digit password reset codes (`/auth/forgot-password`, `/auth/reset-password`), per-portal saved account memory, and Show/Hide password toggles.

### 2. Dashboards & Operations
- **Admin Console (`/admin`)**: Real-time hospital telemetry KPIs, Staff Directory management, Medical Specialists onboarding, User Accounts role controls, Platform Appointments, and Patient Satisfaction Reviews.
- **Doctor Portal**: Clinical telemetry KPIs, consultation breakdown, patient roster & private patient registration during scheduling, appointment approvals, WebRTC video session launch, and availability controls.
- **Patient Portal**: Biometric vitals tracker (BP, Heart Rate, Glucose, Blood Count, Health Score), Weight & Weekly Activity analytics, Lab Diagnostic Results, Upcoming Consultation countdown, Medication reminders, and Feedback submission.

### 3. AI Healthcare Assistant & Medical Record Analysis
- **RAG Healthcare Assistant (`POST /chat`)**: Answers educational health questions using medical knowledge base documents (`ai/knowledge_base/documents/`) combined with Gemini (`google-genai`). Automatically uses ChromaDB + `SentenceTransformer` locally when installed and falls back to lightweight keyword retrieval in low-RAM cloud environments.
- **PDF Report Analyzer (`/medical-records/upload`)**: Extracts text from uploaded PDF medical reports (`pypdf`) and generates plain-language AI summaries and terminology explanations.

### 4. Real-Time Video Consultations
- **WebRTC Telehealth (`/video/...`)**: WebSocket signaling room tied to confirmed appointments, allowing doctors to start live consultation rooms and patients to join securely.

---
## Backend-link
**Backend** - https://medicare-ai-1-ezl6.onrender.com/
**Frontend** - https://medicare-aihospital-management-system.netlify.app

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, CSS3 (Responsive Hospital Management UI) |
| **Backend** | FastAPI, Uvicorn, SQLAlchemy 2, Pydantic, PyJWT, pwdlib (Argon2) |
| **Database** | PostgreSQL (`psycopg` v3) in production / local `.env`, automatic SQLite fallback |
| **AI & RAG** | Google Gemini (`google-genai`), `pypdf`, ChromaDB + `sentence-transformers` (optional local embeddings) |
| **Real-Time** | FastAPI WebSockets + WebRTC (`VideoConsultation.jsx`) |

---

## Project Structure

```text
medicare-ai/
├── ai/
│   ├── ingestion/               # Vector DB ingestion scripts
│   ├── knowledge_base/documents/# Curated health education text sources
│   └── rag/                     # RAG retriever (ChromaDB + fallback), prompts & Gemini generator
├── backend/
│   ├── app/
│   │   ├── api/                 # Auth, patients, management, medical_records, video_consultation
│   │   ├── models/              # SQLAlchemy ORM models
│   │   ├── schemas/             # Pydantic validation schemas
│   │   ├── services/            # Analytics, appointment, notification, PDF report services
│   │   ├── database.py          # DATABASE_URL / DB_* / SQLite engine setup
│   │   ├── main.py              # FastAPI entrypoint & CORS setup
│   │   └── security.py          # JWT & Argon2 password utilities
│   ├── create_admin.py          # CLI script to seed an Admin user
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/          # MediCareLogo, VideoConsultation
│   │   ├── App.jsx              # Unified Patient, Doctor & Admin frontend
│   │   └── App.css
│   ├── .env.example
│   └── package.json
├── Procfile
├── render.yaml                  # Render Blueprint deployment config
└── requirements.txt             # Root backend dependencies
```

---

## Local Development Setup

### Prerequisites
- Python 3.11+ (3.12 / 3.13)
- Node.js 18+ and `npm`
- PostgreSQL (optional — SQLite works out of the box if PostgreSQL env vars are omitted)

### 1. Backend Setup
```powershell
cd medicare-ai
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create a `.env` file in `medicare-ai/` (do not commit `.env`):
```env
JWT_SECRET_KEY=replace-with-a-strong-random-secret
GEMINI_API_KEY=your-google-gemini-api-key

# Optional PostgreSQL config (omit to use local SQLite backend/medicare.db)
DB_USER=postgres
DB_PASSWORD=yourpassword
DB_HOST=localhost
DB_PORT=5432
DB_NAME=medicare_ai
```

Create an initial Administrator account (optional):
```powershell
python -m backend.create_admin
```

Start the FastAPI backend:
```powershell
uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

### 2. Frontend Setup
```powershell
cd medicare-ai/frontend
copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in your browser (`/admin` opens the Administrator Portal).

---

## Deploying the Backend on Render

This repository includes [render.yaml](render.yaml) and [Procfile](Procfile) configured for Render Web Services.

| Setting | Value |
| --- | --- |
| **Root Directory** | *(leave blank / repository root)* |
| **Build Command** | `pip install --upgrade pip && pip install -r requirements.txt` |
| **Start Command** | `uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port $PORT` |
| **Health Check Path** | `/health` |

### Required / Recommended Render Environment Variables
- `PYTHON_VERSION`: `3.12.8`
- `JWT_SECRET_KEY`: Random secret string for signing JWT tokens
- `GEMINI_API_KEY`: Your Gemini API key for AI chat & report summarization
- `DATABASE_URL`: Internal PostgreSQL URL from Render Postgres (optional — falls back to SQLite if unset)
- `FRONTEND_URL`: Deployed frontend URL for CORS (e.g., `https://your-app.vercel.app`)

---

## Core API Endpoints

- `GET /` & `GET /health` — Service status and Render health check
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me` — Registration, portal-checked login, profile
- `POST /auth/forgot-password`, `POST /auth/reset-password` — 6-digit password reset flow
- `POST /chat` — AI Healthcare RAG Assistant
- `GET/POST/PUT/DELETE /patients/` — Role-isolated patient directory management
- `GET/POST/PUT/PATCH /doctors/` — Specialist roster & availability
- `GET/POST/PATCH/DELETE /appointments/` — Consultation scheduling & status transitions
- `POST/GET/DELETE /medical-records/...` — Diagnostic PDF upload & AI summarization
- `GET/PATCH/DELETE /notifications/` — Real-time appointment alerts
- `GET/POST /feedback/` — Consultation ratings & reviews
- `POST /video/{appointment_id}/start` & `WS /video/ws/{appointment_id}` — WebRTC consultation signaling

---

> **Medical Disclaimer:** The AI Assistant and diagnostic report summaries are provided strictly for **educational information only** and are not a substitute for professional medical advice, diagnosis, or treatment.
