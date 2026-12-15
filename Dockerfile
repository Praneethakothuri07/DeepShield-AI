# Stage 1: Build React + Vite + Tailwind CSS production bundle
FROM node:20-alpine AS frontend-builder

WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json* ./
RUN npm install --no-audit --no-fund

COPY frontend/ ./
RUN npm run build


# Stage 2: FastAPI + OpenCV + PyTorch single-service runtime
FROM python:3.11-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PORT=8000 \
    DEEPSHIELD_FRONTEND_DIST=/app/backend/static

WORKDIR /app/backend

# Minimal native libraries required by OpenCV headless and PyTorch on Debian slim
RUN apt-get update && apt-get install -y --no-install-recommends \
    libglib2.0-0 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt ./requirements.txt

# Install CPU-only PyTorch wheels first so Render builds stay fast and compact,
# then install the remaining Python dependencies.
RUN pip install --upgrade pip && \
    pip install --index-url https://download.pytorch.org/whl/cpu "torch>=2.3.0" "torchvision>=0.18.0" && \
    pip install -r requirements.txt

COPY backend/ ./
COPY --from=frontend-builder /app/frontend/dist ./static

RUN mkdir -p /app/backend/data /app/backend/temp_uploads /app/backend/demo_assets /app/backend/weights

EXPOSE 8000

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
