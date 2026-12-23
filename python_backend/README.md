# FreshVision AI — Python FastAPI + EfficientNet-B0 Reference Backend

This folder provides a complete standalone Python implementation matching the
FreshVision AI architecture (FastAPI, PyTorch EfficientNet-B0, Grad-CAM, and
SQLite) for local training, evaluation, or GPU deployment.

> **Live Web App Note:** Inside this hosted web workspace, the interactive
> FreshVision AI app runs via Node.js/Express (`server.ts`) using live
> server-side Gemini Vision inference and SQLite (`data/freshvision.sqlite`).
> Use this Python backend when deploying your own fine-tuned EfficientNet-B0
> checkpoint locally.

## 1. Setup

```bash
cd python_backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

## 2. Provide Fine-Tuned Weights

Place your fine-tuned EfficientNet-B0 state dictionary at:

```
python_backend/weights/efficientnet_b0_freshvision.pth
```

Expected classes (`model.py`):
- Produce classes (e.g., Apple, Banana, Orange, Tomato, Potato, Cucumber, Broccoli, Bell Pepper)
- Freshness heads: `Fresh` vs `Rotten`

If the `.pth` checkpoint is absent, the API returns HTTP `503` with a clear
message instead of generating random predictions.

## 3. Run the FastAPI Server

```bash
uvicorn app:app --host 0.0.0.0 --port 8000 --reload
```

Interactive OpenAPI docs are available at `http://localhost:8000/docs`.
