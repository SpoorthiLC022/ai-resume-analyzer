# AI Resume Analyzer (ResumeAI)

A full-stack **AI Resume Analyzer** web application that parses PDF and DOCX resumes, computes ATS compatibility scores, extracts technical skills, detects missing keywords, matches resumes against target job descriptions, persists analysis history per user in MySQL/TiDB Cloud, and exports downloadable PDF reports.

---

## Live Deployments

- **Frontend (Vercel):** [https://ai-resume-analyzer-chi-sable.vercel.app](https://ai-resume-analyzer-chi-sable.vercel.app)
- **Backend API (Render):** [https://ai-resume-analyzer-backend-2026-x4yu.onrender.com](https://ai-resume-analyzer-backend-2026-x4yu.onrender.com)
- **Backend Health Check:** [https://ai-resume-analyzer-backend-2026-x4yu.onrender.com/api/health](https://ai-resume-analyzer-backend-2026-x4yu.onrender.com/api/health)

---

## Main Features

- **JWT Authentication & Protected Routes:** Email signup, login, logout, password hashing (`bcryptjs`), and route protection (`ProtectedRoute`).
- **In-Memory Resume Upload & Parsing:** Accepts `.pdf` (`pdf-parse`) and `.docx` (`mammoth`) files up to 5 MB in memory (`multer.memoryStorage()`) without storing uploaded user files on disk.
- **ATS Scoring & Keyword Analysis:** Evaluates resume sections, quantified metrics, and technical skills using word-boundary matching (with optional OpenAI LLM enhancement when `OPENAI_API_KEY` is configured).
- **Job Description Matching:** Compares resume content against any pasted job description to compute a match percentage and highlight missing skills.
- **User Analysis History & Analytics:** Persists resumes, ATS scores, and job match scores per authenticated user in MySQL / TiDB Cloud (`GET /api/resumes`).
- **Client-Side PDF Report Export:** Generates downloadable multi-page PDF analysis reports via `jsPDF`.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, React Router v7, Tailwind CSS v4, Axios, Framer Motion, React Dropzone, React Hot Toast, jsPDF, Lucide React |
| **Backend** | Node.js, Express 5, `mysql2`, `jsonwebtoken`, `bcryptjs`, `multer`, `pdf-parse` v2, `mammoth`, `express-rate-limit`, `cors`, `openai` (optional) |
| **Database** | MySQL 8 (Local) / TiDB Cloud Serverless (Production with strict TLS `TLSv1.2`, `rejectUnauthorized: true`) |
| **Hosting** | Vercel (Frontend SPA) & Render (Express API) |

---

## Architecture

```text
+---------------------------+        HTTPS / REST (JWT)        +-----------------------------------+
|  React + Vite Frontend    |  ----------------------------->  |  Express 5 Backend (Render)       |
|  (Vercel)                 |                                  |  - Auth & Rate Limiting           |
|  - Welcome / Login/Signup |  <-----------------------------  |  - In-Memory PDF/DOCX Parser      |
|  - Upload + JD Match      |        JSON Analysis Data        |  - ATS & Job Match Engine         |
|  - Dashboard & PDF Export |                                  +-----------------------------------+
+---------------------------+                                                    |
                                                                     TLS 1.2 + CA Verified
                                                                                 v
                                                               +-----------------------------------+
                                                               |  TiDB Cloud / MySQL 8             |
                                                               |  Database: resume_analyzer        |
                                                               |  Tables: users, resumes, analysis |
                                                               +-----------------------------------+
```

---

## Local Installation & Setup

### Prerequisites
- Node.js 18+ and npm
- MySQL 8+ (or a TiDB Cloud cluster) with a `resume_analyzer` database created

### 1. Clone the Repository
```bash
git clone https://github.com/SpoorthiLC022/ai-resume-analyzer.git
cd ai-resume-analyzer
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your local MySQL credentials and a strong `JWT_SECRET`, then start the server:
```bash
npm start
```
The backend starts on `http://localhost:5000` and verifies/creates the `users`, `resumes`, and `analysis` tables automatically.

### 3. Frontend Setup
```bash
cd ../frontend
npm install
npm run dev
```
`frontend/.env.development` configures `VITE_API_URL=http://localhost:5000` for local development. Open `http://localhost:5173`.

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Description |
| :--- | :--- |
| `PORT` | Server port (default `5000`) |
| `DB_HOST` | MySQL / TiDB host |
| `DB_PORT` | Database port (`3306` for local MySQL, `4000` for TiDB Cloud) |
| `DB_USER` | Database username (include cluster prefix for TiDB Cloud) |
| `DB_PASSWORD` | Database password |
| `DB_NAME` | Database name (`resume_analyzer`) |
| `DB_SSL` | Set `true` for TiDB Cloud TLS, `false` for local MySQL |
| `DB_SSL_CA` | Optional CA certificate path or inline PEM content when `DB_SSL=true` |
| `JWT_SECRET` | Secret key used to sign/verify JWT tokens |
| `FRONTEND_URL` | Allowed CORS origin(s) (e.g. `https://ai-resume-analyzer-chi-sable.vercel.app`) |
| `OPENAI_API_KEY` | Optional OpenAI API key for LLM-based analysis |

### Frontend (`frontend/.env.example`)
| Variable | Description |
| :--- | :--- |
| `VITE_API_URL` | Backend API base URL without `/api` suffix (`https://ai-resume-analyzer-backend-2026-x4yu.onrender.com` in production) |

---

## Deployment Overview

- **Database (TiDB Cloud):** Create database `resume_analyzer` and connect over port `4000` with `DB_SSL=true` (`rejectUnauthorized: true`, TLS `1.2+`).
- **Backend (Render):**
  - Root Directory: `backend`
  - Build Command: `npm install`
  - Start Command: `npm start`
  - Configure all backend environment variables in Render Dashboard.
- **Frontend (Vercel):**
  - Root Directory: `frontend`
  - Build Command: `npm run build`
  - Output Directory: `dist`
  - Set `VITE_API_URL` to your Render backend URL. `frontend/vercel.json` handles SPA route rewrites.

---

## Security Features

- Passwords hashed with `bcryptjs` (`10` salt rounds) and validated on signup/login.
- Strict `JWT_SECRET` requirement (no hardcoded fallback secret) and `authMiddleware` on all resume/analysis endpoints.
- Ownership checks (`resume.user_id === req.user.id`) to prevent IDOR access across users.
- In-memory file uploads (`multer.memoryStorage()`) limited to 5 MB and `.pdf` / `.docx` MIME types; no public `/uploads` static directory.
- `express-rate-limit` on `/api/auth/login`, `/api/auth/signup`, and `/api/*`.
- Explicit CORS allowlist and parameterized `mysql2` queries.

---

## Verification & Project Status

- **Frontend Lint & Build:** Verified with `npm run lint` (`0` errors) and `npm run build`.
- **Backend & Database:** Verified locally against MySQL 8 and in production on Render + TiDB Cloud (`GET /api/health` returning HTTP `200`).

---

## Author

**Spoorthi L C**

GitHub: [@SpoorthiLC022](https://github.com/SpoorthiLC022)
