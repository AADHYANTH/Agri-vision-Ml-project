FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    TF_USE_LEGACY_KERAS=1 \
    MODEL_DIR=models \
    ENV=production

RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 10001 agrivision

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && pip check

COPY --chown=agrivision:agrivision main.py .
COPY --chown=agrivision:agrivision core/ core/
COPY --chown=agrivision:agrivision routers/ routers/
COPY --chown=agrivision:agrivision schemas/ schemas/
COPY --chown=agrivision:agrivision models/crop_recommendation.joblib models/crop_yield.joblib models/crop_price.joblib models/disease_model.h5 models/disease_labels.json models/

USER agrivision
EXPOSE 8000
CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]
