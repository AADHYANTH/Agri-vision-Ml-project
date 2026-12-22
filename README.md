# AgriVision

AgriVision is a full-stack machine learning application designed to help farmers make informed crop, yield, market price, and plant disease decisions. It combines an interactive Next.js interface with a Python inference API.

## Features

- **Crop recommendation** — suggests a crop using soil nutrients, pH, temperature, humidity, and rainfall.
- **Crop yield estimation** — estimates yield in tonnes per hectare using crop, season, region, and farm inputs.
- **Mandi price prediction** — estimates market prices in Indian rupees per quintal.
- **Plant disease detection** — identifies one of 38 plant disease or healthy-leaf categories from a JPEG or PNG image and visualizes influential regions using Grad-CAM.
- **Prediction history** — maintains separate histories for individual browsers using PostgreSQL and Prisma, with browser storage available during local development.
- **PDF reports** — exports prediction results, available explanations, and disease heatmaps.

## Technology stack

The versions below reflect the current pinned backend requirements and frontend lockfile.

| Layer | Technologies |
| --- | --- |
| Frontend | Node.js 22, Next.js 16.5.3, React 19.3.1, TypeScript 5.9, Tailwind CSS 3.4 |
| API | Python 3.11, FastAPI 0.168.4, Uvicorn 0.58.0, Pydantic 2.14.4 |
| Machine learning | scikit-learn 1.6.1, TensorFlow 2.21.0, tf-keras 2.21.0, Joblib 1.5.3 |
| Data processing | NumPy 2.2.6, pandas 2.3.3, SciPy 1.15.3, OpenCV 4.12.0.88 |
| Database | PostgreSQL, Prisma 6.19.3, Neon-compatible connection pooling |
| Validation and reporting | Zod 4.6.7, React Hook Form, jsPDF 4.2.1 |
| Testing and deployment | Jest 30, pytest 9.2.0, ESLint 9, Docker, GitHub Actions, Vercel (deployment target) |

The application uses the original trained model artifacts with compatible library versions. The disease inference pipeline now matches the training image preprocessing and includes the original class mapping. Regression outputs report estimates without an artificial confidence percentage.

## Architecture

```mermaid
flowchart TD
    U[Browser] --> F[Next.js frontend]
    F --> A[FastAPI inference API]
    F --> P[Prisma history API]
    P --> D[(PostgreSQL / Neon)]
    A --> M[Four trained ML models]
```

```text
frontend/           Next.js app, prediction forms, dashboard and Prisma migrations
backend/            FastAPI routes, inference, feature importance and Grad-CAM
backend/models/     Trained artifacts and disease label mapping
.github/workflows/  Continuous integration
```

## Trained models

Place the following four binary artifacts in `backend/models/` before starting the backend or building its Docker image.

| Artifact | Purpose |
| --- | --- |
| `crop_recommendation.joblib` | Crop recommendation |
| `crop_yield.joblib` | Crop yield regression |
| `crop_price.joblib` | Market price regression |
| `disease_model.h5` | Plant disease classification |

The repository includes `backend/models/disease_labels.json`, which maps the disease model outputs to the 38 original training classes. The trained binary artifacts are excluded from Git due to their size and must be supplied separately. Keep scikit-learn and legacy Keras compatibility versions aligned with the serialized models.

## Run locally

Use **Python 3.11** and **Node.js 22**. Start the backend and frontend in separate terminals, each from the repository root.

### Backend

```bash
cd backend
python3.11 -m venv env
./env/bin/python -m pip install -r requirements.txt
[ -f .env ] || cp .env.example .env
./env/bin/python -m uvicorn main:app --reload --port 8000
```

Open the [health endpoint](http://localhost:8000/health) and confirm that all four models report `loaded: true`. Interactive API documentation is available at [localhost:8000/docs](http://localhost:8000/docs).

### Frontend

```bash
cd frontend
npm ci
[ -f .env ] || cp .env.example .env
npx prisma generate
npm run dev
```

Open [localhost:3000](http://localhost:3000).

For local development, configure `frontend/.env` using the example below.

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:8000
DATABASE_URL=
```

With `npm run dev`, the browser sends predictions to the Next.js server, which forwards them to `NEXT_PUBLIC_API_URL`. Keep FastAPI running; if Next.js picks another port (such as `3001`), open the URL it prints. No backend CORS change is needed for those requests.

With an empty database URL, the frontend stores up to 50 prediction results in the local browser. To use PostgreSQL, set `DATABASE_URL` to a database connection string. For a new empty Neon database, use its direct connection string to apply the versioned migrations from the frontend directory.

```bash
npx prisma migrate deploy
npx prisma migrate status
```

Switch to the pooled connection string for application requests and restart the frontend.

## Testing

From `frontend/`:

```bash
npm run lint
npm test -- --runInBand
npm run build
```

From `backend/`:

```bash
./env/bin/python -m pip install -r requirements-dev.txt
./env/bin/python -m pytest -q
```

To run the browser regression suite, start FastAPI with all four models loaded and start `npm run dev` with `DATABASE_URL` empty so test results stay in the test browser. Then, from `frontend/`:

```bash
npx playwright install chromium
npm run test:e2e
```

Set `E2E_BASE_URL` to the URL printed by Next.js if it didn't start on port `3000`. The suite exercises three scenarios per predictor, including validation and recovery, and checks PDF downloads and local history.

## Deployment

The intended cloud setup is Vercel Hobby for the Next.js frontend and Python container, Vercel Container Registry for the model-containing image, and Neon Free for PostgreSQL. The Docker image includes all four model artifacts and the disease label mapping. Cloud deployment and public URL verification are pending.

For the frontend, set the Vercel project root to `frontend`, use Node.js 22 and the build command `npm run build`. Configure the following environment variables in production.

| Service | Variable | Value |
| --- | --- | --- |
| Frontend | `NEXT_PUBLIC_API_URL` | Deployed HTTPS API origin |
| Frontend | `DATABASE_URL` | Pooled Neon PostgreSQL connection string |
| Backend | `ENV` | `production` |
| Backend | `MODEL_DIR` | `models` |
| Backend | `PORT` | `8000` |
| Backend | `ALLOWED_ORIGINS` | Exact frontend production origin |

Store database credentials in environment variables and keep `.env` files out of version control. Check the hosted `/health` endpoint, exercise all prediction features and confirm results persist in the dashboard before sharing the production URL.
