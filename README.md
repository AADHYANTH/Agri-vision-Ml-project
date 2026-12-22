
# 🌾 AgriVision — ML-Powered Farming Decisions for Indian Farmers

**Crop recommendation, yield estimation, mandi price prediction, and plant disease detection — four machine-learning models in one full-stack web app.**

[![Live Demo](https://img.shields.io/badge/▶_Live_Demo-agrivision--aadhyanth.vercel.app-2ea44f?style=for-the-badge)](https://agrivision-aadhyanth.vercel.app/)
[![GitHub stars](https://img.shields.io/github/stars/AADHYANTH/Agri-vision-Ml-project?style=for-the-badge)](https://github.com/AADHYANTH/Agri-vision-Ml-project/stargazers)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python_3.11-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![TensorFlow](https://img.shields.io/badge/TensorFlow-DenseNet121-FF6F00?style=for-the-badge&logo=tensorflow)](https://www.tensorflow.org/)
[![CI](https://img.shields.io/github/actions/workflow/status/AADHYANTH/Agri-vision-Ml-project/ci.yml?style=for-the-badge&label=CI)](https://github.com/AADHYANTH/Agri-vision-Ml-project/actions)

> **Try it now, no signup:** https://agrivision-aadhyanth.vercel.app/

![AgriVision home page](docs/screenshots/home.jpg)

---

## Why AgriVision?

A farmer's season is decided by four questions: *What should I plant? How much will I harvest? What price will I get at the mandi? Is my crop sick?* AgriVision answers all four with trained ML models behind a simple web interface — built for Indian farming conditions (mandi prices in ₹/quintal, soil and rainfall inputs a farmer actually knows).

## Features

- 🌱 **Crop recommendation** — suggests a crop from soil NPK, pH, temperature, humidity, and rainfall.
- 📈 **Yield estimation** — estimates harvest in tonnes/hectare from crop, season, region, and farm inputs.
- 💰 **Mandi price prediction** — estimates market price in ₹ per quintal.
- 🍃 **Plant disease detection** — classifies a leaf photo into 38 disease/healthy categories (DenseNet121 transfer learning, ~87k augmented training images) with **Grad-CAM heatmaps** showing *where* the model sees disease.
- 🗂️ **Prediction history** — per-browser history stored in PostgreSQL via Prisma.
- 📄 **PDF reports** — export any prediction, its explanation, and the disease heatmap.


| Disease detection | Yield estimation |
|---|---|
| ![Disease detection](docs/screenshots/disease-detection.jpg) | ![Yield estimation](docs/screenshots/yield-estimate.jpg) |

## Demo walkthrough (2 minutes)

1. Open the [live demo](https://agrivision-aadhyanth.vercel.app/) → **Get started**.
2. **Crop recommendation:** enter soil values (try N=90, P=42, K=43, pH=6.5, temp=21°C, humidity=82%, rainfall=203mm) → get a crop suggestion.
3. **Plant disease check:** upload any leaf photo (JPEG/PNG) → get the predicted category plus a Grad-CAM heatmap.
4. **Yield / Price:** pick a crop and season → get estimates.
5. Download the **PDF report** for any result.

## Architecture

```
Browser ──► Next.js 16 frontend (React 19, TypeScript, Tailwind)
              ├──► FastAPI inference API (Python 3.11) ──► 4 trained ML models
              └──► Prisma history API ──► PostgreSQL (Neon)
```

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS |
| API | Python 3.11, FastAPI, Uvicorn, Pydantic |
| ML | scikit-learn, TensorFlow/Keras (DenseNet121), OpenCV, Grad-CAM |
| Database | PostgreSQL + Prisma |
| Quality | Jest, pytest, Playwright e2e, ESLint, Docker, GitHub Actions CI |
| Hosting | Vercel (frontend + API container), Neon (PostgreSQL) |

## Models

| Model | Task | Approach | Training data |
|---|---|---|---|
| Crop recommendation | Classification | scikit-learn | |
| Yield estimation | Regression | scikit-learn | |
| Mandi price | Regression | scikit-learn | |
| Disease detection | Image classification, 38 classes | DenseNet121 transfer learning + Grad-CAM | ~87,000 augmented leaf images |

> Note: trained model artifacts are not committed to git (size).

## Run locally

Requirements: **Python 3.11**, **Node.js 22**.

```bash
# Backend (terminal 1)
cd backend
python3.11 -m venv env
./env/bin/python -m pip install -r requirements.txt
[ -f .env ] || cp .env.example .env
./env/bin/python -m uvicorn main:app --reload --port 8000
# check http://localhost:8000/health — all four models should report loaded: true
# API docs: http://localhost:8000/docs
```

```bash
# Frontend (terminal 2)
cd frontend
npm ci
[ -f .env ] || cp .env.example .env   # set NEXT_PUBLIC_API_URL=http://localhost:8000
npx prisma generate
npm run dev                            # http://localhost:3000
```

With an empty `DATABASE_URL`, history is stored in the browser (up to 50 results) — no database needed for a quick local run.

## Tests

```bash
cd frontend && npm run lint && npm test -- --runInBand && npm run build
cd backend && ./env/bin/python -m pytest -q
```

## Roadmap

- [ ] Publish model artifacts (GitHub Releases / Hugging Face) for one-command local setup
- [ ] Hindi + Telugu interface for farmer accessibility
- [ ] Weather API integration (auto-fill temperature/humidity/rainfall by location)
- [ ] Treatment suggestions per detected disease
- [ ] Mobile PWA / offline disease check

## Contributing

Issues and PRs are welcome — especially dataset improvements, regional crop coverage, and translations. Please open an issue first for larger changes.

## Author

Built by **Aadhyanth** — VIT Chennai CSE 2025, full-stack + AI developer, Hyderabad.
Portfolio: [aadhyanth.in](https://aadhyanth.in) · GitHub: [@AADHYANTH](https://github.com/AADHYANTH)

## License

MIT — see [LICENSE](LICENSE).

---

⭐ **If AgriVision is useful or interesting to you, a star helps other developers and farmers discover it. Thank you!**
