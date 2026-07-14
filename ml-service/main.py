"""HR Helpdesk ML Service – FastAPI
Endpoints:
  GET  /health        – liveness check
  GET  /model-info    – model metadata
  POST /predict       – categorize a ticket
  POST /retrain       – retrain model on new data
"""
from __future__ import annotations

import io
import json
import os
import time
from pathlib import Path
from typing import Optional

import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from model import HRTicketClassifier

# ── Config ───────────────────────────────────────────────────
MODEL_DIR = Path(os.getenv("MODEL_DIR", "./models"))
DATA_DIR = Path("./data")
MODEL_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="HR Helpdesk ML Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load classifier at startup
classifier = HRTicketClassifier(model_dir=str(MODEL_DIR))

@app.on_event("startup")
async def startup():
    global classifier
    model_path = MODEL_DIR / "classifier.joblib"
    if model_path.exists():
        classifier.load()
        print(f"✅ Model loaded from {model_path}")
    else:
        print("ℹ️  No saved model found – training on default dataset...")
        default_csv = DATA_DIR / "training_data.csv"
        if default_csv.exists():
            df = pd.read_csv(default_csv)
            result = classifier.train(df)
            classifier.save()
            print(f"✅ Model trained: accuracy={result['accuracy']:.3f}")
        else:
            print("⚠️  No training data found. POST /retrain to train model.")


# ── Schemas ──────────────────────────────────────────────────
class PredictRequest(BaseModel):
    title: str
    description: str

class PredictResponse(BaseModel):
    category: str
    confidence: float
    all_scores: dict[str, float]

class RetrainRequest(BaseModel):
    csv_data: Optional[str] = None  # Raw CSV string

class RetrainResponse(BaseModel):
    accuracy: float
    f1_score: float
    samples: int
    message: str
    trained_at: str


# ── Endpoints ────────────────────────────────────────────────
@app.get("/health")
async def health():
    return {"status": "ok", "model_loaded": classifier.is_trained}


@app.get("/model-info")
async def model_info():
    if not classifier.is_trained:
        return {"trained": False}
    return {
        "trained": True,
        "accuracy": classifier.metadata.get("accuracy"),
        "f1_score": classifier.metadata.get("f1_score"),
        "trained_at": classifier.metadata.get("trained_at"),
        "samples": classifier.metadata.get("samples"),
        "categories": classifier.metadata.get("categories", []),
    }


@app.post("/predict", response_model=PredictResponse)
async def predict(req: PredictRequest):
    if not classifier.is_trained:
        raise HTTPException(503, "Model not trained yet. POST /retrain first.")

    text = f"{req.title} {req.description}"
    category, confidence, all_scores = classifier.predict(text)

    return PredictResponse(
        category=category,
        confidence=round(confidence, 4),
        all_scores={k: round(v, 4) for k, v in all_scores.items()},
    )


@app.post("/retrain", response_model=RetrainResponse)
async def retrain(req: RetrainRequest):
    global classifier

    if req.csv_data:
        try:
            df = pd.read_csv(io.StringIO(req.csv_data))
        except Exception as e:
            raise HTTPException(400, f"Invalid CSV: {e}")
    else:
        default_csv = DATA_DIR / "training_data.csv"
        if not default_csv.exists():
            raise HTTPException(404, "No training data found")
        df = pd.read_csv(default_csv)

    required_cols = {"title", "description", "category"}
    if not required_cols.issubset(df.columns):
        raise HTTPException(400, f"CSV must have columns: {required_cols}")

    df = df.dropna(subset=["title", "description", "category"])
    if len(df) < 10:
        raise HTTPException(400, "Need at least 10 training samples")

    result = classifier.train(df)
    classifier.save()

    return RetrainResponse(
        accuracy=round(result["accuracy"], 4),
        f1_score=round(result["f1_score"], 4),
        samples=result["samples"],
        message=f"Model retrained on {result['samples']} samples",
        trained_at=result["trained_at"],
    )


# ── Startup ──────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=5001,
        log_level="info",
    )