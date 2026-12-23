import csv
import io
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse
from PIL import Image, UnidentifiedImageError

from database import init_db, insert_inspection, list_inspections
from model import FreshVisionModel

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png"}
MAX_BYTES = 10 * 1024 * 1024

app = FastAPI(title="FreshVision AI API", version="1.0.0")
model = FreshVisionModel()


@app.on_event("startup")
def startup() -> None:
    init_db()


@app.get("/api/health")
def health() -> dict:
    return {
        "ok": True,
        "modelLoaded": model.is_loaded,
        "weightsPath": str(model.weights_path),
    }


@app.post("/api/analyze")
async def analyze(file: UploadFile = File(...)) -> dict:
    filename = Path(file.filename or "upload.jpg").name
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Only JPG, JPEG, and PNG images are supported.")

    payload = await file.read()
    if len(payload) == 0:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")
    if len(payload) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds the 10 MB size limit.")

    try:
        image = Image.open(io.BytesIO(payload))
        image.verify()
        image = Image.open(io.BytesIO(payload)).convert("RGB")
    except UnidentifiedImageError as exc:
        raise HTTPException(status_code=400, detail="File is not a valid image.") from exc

    try:
        prediction, gradcam_url = model.predict(image)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    record = insert_inspection(
        image_name=filename,
        produce_name=str(prediction["produceName"]),
        freshness_status=str(prediction["freshnessStatus"]),
        confidence=float(prediction["confidence"]),
        model_engine=str(prediction["modelEngine"]),
    )
    record["gradCamDataUrl"] = gradcam_url
    return {"inspection": record}


@app.get("/api/inspections")
def inspections(
    status: Optional[str] = Query(default=None),
    limit: int = Query(default=200, ge=1, le=500),
) -> dict:
    return {"inspections": list_inspections(status=status, limit=limit)}


@app.get("/api/export/csv")
def export_csv(status: Optional[str] = Query(default=None)) -> StreamingResponse:
    rows = list_inspections(status=status, limit=500)
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["ID", "Image Name", "Produce Type", "Freshness Status", "Confidence (%)", "Model", "Date"])
    for r in rows:
        writer.writerow([
            r["id"],
            r["imageName"],
            r["produceName"],
            r["freshnessStatus"],
            r["confidence"],
            r["modelEngine"],
            r["createdAt"],
        ])
    buffer.seek(0)
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="freshvision-inspections.csv"'},
    )
