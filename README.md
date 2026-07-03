# AgriVision

**Ultimate Farmer Helper** — a full-stack web app that helps farmers choose crops, estimate yield, check mandi prices, and detect plant disease from photos.

[![CI](https://github.com/aadhyanthrao/agrivision/actions/workflows/ci.yml/badge.svg)](https://github.com/aadhyanthrao/agrivision/actions/workflows/ci.yml)

---

## What it does

| Tool | What you enter | What you get |
|------|----------------|--------------|
| **Crop recommendation** | Soil nutrients (N, P, K), pH, temperature, humidity, rainfall | Suggested crop for your conditions |
| **Yield estimate** | Crop, season, state, farm area (quick or detailed farm data) | Estimated tonnes per hectare |
| **Market price** | State → district → mandi → commodity → variety → grade | Price estimate (₹ / quintal) |
| **Plant disease check** | Photo of an affected leaf (JPEG/PNG) | Disease label, confidence, optional heatmap |

The **dashboard** saves prediction history to PostgreSQL and supports **PDF export**. Sign-in is a **demo gate** only (any valid email + password) — there is no real authentication.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  frontend/          Next.js 14 (App Router)                 │
│  • Demo sign-in → predictors hub                            │
│  • Prisma + Neon PostgreSQL for prediction history          │
│  • Calls ML API via NEXT_PUBLIC_API_URL                     │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP
┌──────────────────────────▼──────────────────────────────────┐
│  backend/           FastAPI + scikit-learn / TensorFlow     │
│  • Loads .joblib + .h5 models at startup                    │
│  • Feature importance (tabular) + Grad-CAM (disease)        │
└─────────────────────────────────────────────────────────────┘
```

| Path | Stack |
|------|--------|
| `frontend/` | Next.js 14, TypeScript, Tailwind, Radix UI, react-hook-form, Zod, Prisma |
| `backend/` | FastAPI, Pydantic, scikit-learn, TensorFlow, OpenCV, pytest |

---

## Prerequisites

- **Node.js** 20+
- **Python** 3.12+ (3.11 works for local dev)
- **PostgreSQL** ([Neon](https://neon.tech) recommended for the dashboard)
- **ML model files** in `backend/models/` — see [Models](#models)

---

## Quick start

### 1. Clone and configure

```bash
git clone <your-repo-url>
cd agrivision
```

**Backend:**

```bash
cd backend
cp .env.example .env
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Copy the four model files into `backend/models/` (see [backend/models/README.md](backend/models/README.md)).

**Frontend:**

```bash
cd frontend
cp .env.example .env
# Edit .env: DATABASE_URL, NEXT_PUBLIC_API_URL
npm install
npx prisma migrate dev
```

### 2. Run locally

**Terminal 1 — API (port 8000):**

```bash
cd backend
source .venv/bin/activate
uvicorn main:app --reload --port 8000
```

**Terminal 2 — Web app (port 3000):**

```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). API health: [http://localhost:8000/health](http://localhost:8000/health).

If you see `Cannot find module './948.js'` after big refactors, clear the Next cache:

```bash
cd frontend && rm -rf .next && npm run dev
```

### 3. Environment variables

**`frontend/.env`**

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | FastAPI base URL (e.g. `http://localhost:8000`) |
| `DATABASE_URL` | PostgreSQL connection string (Neon pooled URL recommended) |

**`backend/.env`**

| Variable | Purpose |
|----------|---------|
| `MODEL_DIR` | Path to model folder (default `models`) |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins |
| `ENV` | `development` or `production` |

Never commit real `.env` files. Use `.env.example` as a template.

---

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Model load status |
| `POST` | `/api/recommend` | Crop recommendation |
| `POST` | `/api/yield` | Yield prediction |
| `POST` | `/api/price` | Market price prediction |
| `POST` | `/api/disease` | Disease detection (multipart image) |

---

## Models

Trained artifacts live in `backend/models/` and are **gitignored** (largest file is ~132 MB). See [backend/models/README.md](backend/models/README.md) for filenames and setup.

Price dropdown options are generated from training data:

```bash
cd backend
python scripts/export_price_options.py
```

This updates `frontend/constants/priceOptions.json` and `priceFilterIndex.json`. Commit those JSON files after regenerating.

---

## Testing

```bash
# Backend — mocked models; no .h5/.joblib required on disk for tests
cd backend
pip install -r requirements-dev.txt
pytest

# Frontend
cd frontend
npm test
npm run lint
npm run build
```

---

## Docker (backend only)

```bash
cd backend
docker build -t agrivision-api .
docker run --rm -p 8000:8000 \
  -e ALLOWED_ORIGINS=http://localhost:3000 \
  -v "$(pwd)/models:/app/models:ro" \
  agrivision-api
```

Mount your `models/` directory into the container. There is no frontend Docker image yet.

---

## Project layout

```
.
├── .github/workflows/ci.yml   # Lint, build, test (frontend + backend)
├── frontend/
│   ├── app/                   # Pages & API routes
│   ├── components/            # UI, forms, result cards
│   ├── constants/             # Predictor config, price options
│   ├── lib/                   # API client, PDF, helpers
│   ├── prisma/                # Schema & migrations
│   └── __tests__/             # Jest
└── backend/
    ├── core/                  # Config, inference, Grad-CAM
    ├── routers/               # FastAPI routes
    ├── schemas/               # Pydantic models
    ├── tests/                 # pytest
    ├── models/                # ML artifacts (local only)
    └── scripts/               # Data export utilities
```

---

## CI

On push/PR to `main` or `master`, GitHub Actions runs:

- **Frontend** — `npm ci` → lint → build → Jest
- **Backend** — `pip install -r requirements-dev.txt` → pytest

Update the badge URL in this README if your GitHub repo name differs.

---

## Security notes

- **Demo sign-in** — credentials are logged to the dev server terminal only; no passwords are stored. Do not use this pattern in production.
- If `frontend/.env` was ever committed, **rotate** your `DATABASE_URL` credentials and ensure `.env` stays untracked.
- The disease endpoint accepts user-uploaded images; file size and type limits are enforced in the frontend uploader.

---

## Known limitations

1. **URL typos** — Routes use `yield-predction` and `crop-disease-predction` (missing “i”). Renaming would need redirects and bookmark updates.
2. **Models not in git** — Clone + copy models locally, or use Git LFS / release assets.
3. **Dashboard** — Requires a live `DATABASE_URL`; `/api/predictions` returns 500 if the DB is unreachable.
4. **No docker-compose** — Frontend and backend are started separately.
5. **External crop images** — Some cards load images from third-party URLs; host locally for offline use.

---

## License

Add your license here if publishing publicly.

---

## Contributing

1. Branch from `main` (or `master`).
2. Run backend and frontend tests before opening a PR.
3. Do not commit secrets, `node_modules/`, `.next/`, virtualenv folders, or large model binaries.
