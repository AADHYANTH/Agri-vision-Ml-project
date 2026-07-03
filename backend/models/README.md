# ML model artifacts

These files are **not committed to git** (they exceed GitHub’s 100 MB file limit and total repo size guidelines). Place them here locally before starting the API.

| File | Approx. size | Used for |
|------|--------------|----------|
| `crop_recommendation.joblib` | ~11 MB | Crop recommendation |
| `crop_yield.joblib` | ~100 MB | Yield prediction |
| `crop_price.joblib` | ~132 MB | Market price prediction |
| `disease_model.h5` | ~81 MB | Plant disease detection |

## Local setup

1. Copy your trained artifacts into this folder with the exact filenames above.
2. Start the API: `uvicorn main:app --reload --port 8000`
3. Check [http://localhost:8000/health](http://localhost:8000/health) — all four models should report `loaded`.

## Docker

Mount this directory when running the backend image:

```bash
docker run --rm -p 8000:8000 \
  -v "$(pwd)/models:/app/models:ro" \
  agrivision-api
```

## Sharing models

Options for collaborators who clone the repo:

- **Git LFS** — track `*.joblib` and `*.h5` if your org allows LFS bandwidth.
- **Release assets** — attach models to a GitHub release and document download URLs in the main README.
- **Private storage** — S3, Google Drive, etc., with a setup script.

After placing models locally, regenerate price dropdown data if needed:

```bash
cd backend
python scripts/export_price_options.py
```
