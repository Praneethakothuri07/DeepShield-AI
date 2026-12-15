# DeepShield AI

**"Detect Deception. Protect Digital Trust."**

DeepShield AI is a full-stack digital media verification platform prototype built with **React + Vite + Tailwind CSS + Recharts** on the frontend and **FastAPI + OpenCV + Pillow + NumPy + PyTorch + SQLite + ReportLab** on the backend.

---

## Key Capabilities

- **Cybersecurity Operations Dashboard**: Live SQLite KPIs (total analyzed, authentic, potentially manipulated, average processing time), Recharts telemetry bar & distribution charts, quick upload cards, and recent analysis history.
- **Image Deepfake & Manipulation Detection**: Drag-and-drop upload (`JPG`, `JPEG`, `PNG`, `WEBP` up to 15 MB), pre-analysis preview, deterministic baseline forensic pipeline (Error Level Analysis, 2D FFT high-frequency ratio, Laplacian local noise variance, chroma-luma gradient coupling), optional ELA residual map inspection, and PDF export.
- **Video Frame Extraction & Prototype Analysis**: Upload `MP4`, `MOV`, or `AVI` (up to 100 MB), preview video, configure OpenCV frame sampling intervals (`0.5s` – `5.0s`) and max frames, inspect an interactive Recharts frame-by-frame anomaly timeline, and view prototype disclaimers.
- **Explainable Detection & Scientific Honesty**: Never invents random predictions or fake neural bounding boxes. Clearly distinguishes the **Baseline Forensic Signal Pipeline** from pretrained deepfake neural models, and only flags 8×8 grid blocks when genuine signal residuals exceed `z > 2.1`.
- **SQLite Analysis History & PDF Reports**: Search by filename, filter by image/video, delete records, and download branded ReportLab PDF verification reports.
- **Hackathon Demo Mode**: Built-in synthetic sample portrait & video clip generator for instant live or pre-labeled presentation walkthroughs.
- **Security & Privacy**: Strict extension, MIME, file size, and binary container/image verification; randomized temporary filenames; zero execution of uploaded files; automatic temporary file cleanup in `finally` blocks.

---

## Project Structure

```text
DEEPSHIELD AI/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models/
│   │   │   ├── detector.py
│   │   │   └── schemas.py
│   │   ├── routes/
│   │   │   ├── analysis.py
│   │   │   ├── demo.py
│   │   │   ├── health.py
│   │   │   ├── history.py
│   │   │   └── reports.py
│   │   ├── services/
│   │   │   ├── demo_service.py
│   │   │   ├── image_analyzer.py
│   │   │   ├── preprocessing.py
│   │   │   ├── report_generator.py
│   │   │   └── video_analyzer.py
│   │   └── utils/
│   │       └── file_security.py
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       ├── main.jsx
│       ├── assets/
│       ├── components/
│       ├── layouts/
│       ├── pages/
│       └── services/
└── README.md
```

---

## Running Locally

### 1. Start the Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Interactive Swagger API documentation will be available at `http://127.0.0.1:8000/docs`.

### 2. Start the Frontend (React + Vite)

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.

---

## Deploying as a Single Web Service on Render (Docker)

DeepShield AI ships with a multi-stage [`Dockerfile`](Dockerfile) that builds the React/Vite production bundle and serves both the frontend SPA and FastAPI API from one public Render URL.

1. Push the repository to GitHub/GitLab.
2. In Render, create a **New Web Service** connected to your repository and select **Docker** as the runtime.
3. Leave the **Health Check Path** set to `/api/health`.
4. Render automatically injects `PORT`; the container binds to `0.0.0.0:${PORT}` and serves:
   - React SPA on `/` (with client-side route fallback)
   - Static Vite assets on `/assets/*`
   - All FastAPI endpoints on `/api/*` (and OpenAPI docs on `/docs`)
5. *(Optional)* To persist SQLite history across redeploys, attach a Render **Persistent Disk** (for example mounted at `/var/data`) and set:
   - `DEEPSHIELD_DB_PATH=/var/data/deepshield.db`

### Local Docker Verification

```bash
docker build -t deepshield-ai .
docker run -p 10000:10000 -e PORT=10000 deepshield-ai
```

Then open `http://localhost:10000` (and verify `http://localhost:10000/api/health`).

---

## Integrating a Pretrained Deepfake Model

By default, DeepShield AI runs its **Baseline Forensic Signal Pipeline** (`baseline_prototype`) because no pretrained deepfake model weights are bundled. To upgrade to neural inference:

1. Export a trained PyTorch binary deepfake classifier (e.g., XceptionNet, EfficientNet, or ViT) using `torch.jit.save` expecting `(1, 3, 224, 224)` ImageNet-normalized RGB tensors and returning either a single logit or `[authentic_logit, fake_logit]`.
2. Save the TorchScript file to `backend/weights/deepfake_detector.pt` (or set the `DEEPSHIELD_MODEL_PATH` environment variable).
3. Restart the FastAPI server — `DeepfakeDetectionEngine` will automatically detect the weights and switch to `pretrained_model` mode.
