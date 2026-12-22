# ResumeCraft AI — Smart Resume Builder

A full-stack SaaS Resume Builder built with **React, Vite, Tailwind CSS, Node.js, Express, and MySQL**. Create ATS-friendly resumes using **10 distinct A4 templates**, customize typography/layout/order in a real-time split-screen editor, optimize wording and ATS coverage with an honest AI coach, and export multi-page A4 PDFs with clickable links.

---

## Features

- **Modern SaaS Landing Page & Auth**: Responsive homepage, template gallery, JWT authentication, bcrypt password hashing, and protected dashboard.
- **User Dashboard**: Resume analytics, recently edited resumes, duplicate, delete, edit, and one-click PDF export from any saved resume card.
- **10 Distinct A4 Resume Templates** (with realistic sample preview data & lossless template switching):
  1. Modern Professional
  2. ATS-Friendly Classic
  3. Software Developer
  4. Fresher Resume
  5. Data Scientist
  6. Minimal Professional
  7. Executive Resume
  8. Two-Column Modern
  9. Academic Resume
  10. Creative Professional
- **Split-Screen Live Editor**: 11 structured sections (Personal Info + optional photo, Summary/Objective, Education, Technical Skills, Work Experience, Projects, Certifications, Achievements, Internships, Languages, Volunteer Experience) with Add / Edit / Delete / Save / Hide controls and mobile edit/preview toggle.
- **Real-Time A4 Pagination & Customization**: Live page-aware A4 preview (`210mm x 297mm`), zoom controls, page navigation, full-page preview modal, font family/size, preset color palettes, spacing, margins, section reordering, and Reset Design.
- **Honest AI Resume Coach**: AI Summary Generator, Project Description Improver, Grammar Correction, Action-Verb Rewriting, ATS Keyword Audit, and 0–100 Resume Quality Score. Works with `OPENAI_API_KEY` or `GEMINI_API_KEY`, or seamlessly via built-in deterministic fallback without fabricating experience or skills.
- **Vector & Client PDF Export**: Exports `FirstName_LastName_Resume.pdf` in A4 format with selectable text (when Chrome/Edge headless is available on the server) and clickable email, LinkedIn, GitHub, and portfolio links (`html2pdf.js` fallback + Print Resume `@media print`).

---

## Project Structure

```
Resume Builder/
├── backend/
│   ├── src/
│   │   ├── config/        # Environment & MySQL connection pool
│   │   ├── controllers/   # Auth, Resume, AI, PDF controllers
│   │   ├── db/            # schema.sql (MySQL DDL) & initDb.js
│   │   ├── middleware/    # JWT auth, Zod validation, error handlers
│   │   ├── routes/        # /api/auth, /api/resumes, /api/ai
│   │   ├── services/      # Transactional MySQL CRUD, AI service, PDF service
│   │   └── validators/    # Zod request schemas
│   └── tests/             # Node unit & integration tests
└── frontend/
    └── src/
        ├── components/    # Landing, Dashboard, Editor forms, Live Preview, 10 Templates
        ├── constants/     # Default resume state & 10 template sample datasets
        ├── context/       # AuthContext
        ├── pages/         # Landing, Templates, Login, Register, Dashboard, Editor
        ├── services/      # Axios API clients & PDF export service
        └── utils/         # Validation schemas & resume helpers
```

---

## Prerequisites

- **Node.js** v18+ (tested with Node v24)
- **MySQL Server** 8.0+
- Optional: **OpenAI** or **Google Gemini** API key for LLM-powered AI features
- Optional: **Google Chrome** or **Microsoft Edge** for server-side vector PDF rendering

---

## Setup & Installation

### 1. Install Dependencies

```bash
npm install --prefix backend
npm install --prefix frontend
```

### 2. Configure Environment Variables

Create `backend/.env` from `backend/.env.example`:

```bash
cp backend/.env.example backend/.env
```

Update `backend/.env` with your MySQL credentials and a strong `JWT_SECRET`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=YOUR_MYSQL_PASSWORD
DB_NAME=resumecraft_ai

JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d

# Optional AI Integration (leave blank to use built-in deterministic fallback)
AI_PROVIDER=openai
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.0-flash
```

Optionally create `frontend/.env` (not required in dev because Vite proxies `/api` to `http://localhost:5000`):

```env
VITE_API_URL=/api
```

### 3. Initialize the MySQL Database

Ensure MySQL is running, then run the database initializer (or let the backend initialize tables automatically on startup):

```bash
npm run db:init --prefix backend
```

This creates the `resumecraft_ai` database and all normalized tables (`users`, `resumes`, `resume_personal_info`, `resume_education`, `resume_experience`, `resume_projects`, `resume_skills`, `resume_certifications`, `resume_achievements`, `resume_settings`, `resume_internships`, `resume_languages`, `resume_volunteer`).

---

## Running the Application

Start both servers in separate terminals:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
npm run dev:backend
```

**Terminal 2 — Frontend App (`http://localhost:5173`):**
```bash
npm run dev:frontend
```

Open **http://localhost:5173** in your browser.

---

## Testing

Run backend unit & validation tests:
```bash
npm test --prefix backend
```

Run frontend unit tests & production build check:
```bash
npm test --prefix frontend
npm run build --prefix frontend
```

---

## Production Deployment Preparation (Vercel + Render + Managed MySQL)

Configuration is prepared; **no deployment or external accounts are created automatically**.

### Frontend (Vercel)
- Set **Root Directory** to `frontend`.
- `frontend/vercel.json` rewrites all SPA routes to `index.html`.
- Set `VITE_API_URL` in Vercel Environment Variables to your Render backend URL ending in `/api` (see `frontend/.env.production.example`).
- Rebuild after changing `VITE_API_URL` (Vite embeds it at build time).

### Backend (Render)
- `render.yaml` configures `rootDir: backend`, `startCommand: npm start`, `healthCheckPath: /api/health`, and `NODE_ENV=production`.
- Render provides `PORT`; the app uses `process.env.PORT`.
- Set secrets and environment-specific values manually in the Render Dashboard (never commit them): `CLIENT_URL` (your Vercel origin), `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET` (>= 32 random characters), optional `OPENAI_API_KEY` / `GEMINI_API_KEY`.
- Set `DB_SSL=true` if your managed MySQL provider requires TLS (default `DB_SSL_REJECT_UNAUTHORIZED=true`).
- For TiDB Cloud, keep `DB_SSL=true`, `DB_SSL_REJECT_UNAUTHORIZED=true`, and `DB_SSL_CA_PATH=certs/tidb-ca.pem` (the ISRG Root X1 CA committed at `backend/certs/tidb-ca.pem`; relative paths resolve from `backend/`). TiDB Cloud typically uses port `4000` (`DB_PORT=4000`).
- Production startup fails fast if `JWT_SECRET`, `CLIENT_URL`, `DB_PASSWORD`, or a non-local `DB_HOST` is missing.
- Server-side vector PDF export requires a Chrome/Edge binary (`PDF_BROWSER_PATH`); otherwise the client-side fallback is used and PDF text/hyperlink checks are honestly marked unavailable.

### Database (Managed MySQL)
- Create the `resumecraft_ai` database on your managed provider with a dedicated least-privilege user.
- Startup runs only `CREATE TABLE IF NOT EXISTS` and additive `ALTER TABLE ... ADD COLUMN` migrations; it never drops tables or deletes rows.

