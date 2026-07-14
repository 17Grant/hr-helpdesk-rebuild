"""HR Ticket Classifier using TF-IDF + Logistic Regression"""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder


class HRTicketClassifier:
    """TF-IDF + Logistic Regression ticket categorizer."""

    MODEL_FILE = "classifier.joblib"
    META_FILE = "metadata.json"

    def __init__(self, model_dir: str = "./models"):
        self.model_dir = Path(model_dir)
        self.pipeline: Pipeline | None = None
        self.label_encoder: LabelEncoder | None = None
        self.metadata: dict[str, Any] = {}
        self.is_trained = False

    def _build_text(self, df: pd.DataFrame) -> pd.Series:
        """Combine title + description for training/prediction."""
        return (
            df["title"].fillna("").str.strip()
            + " "
            + df["description"].fillna("").str.strip()
        )

    def train(self, df: pd.DataFrame) -> dict[str, Any]:
        """Train on a DataFrame with columns: title, description, category."""
        df = df.dropna(subset=["title", "description", "category"]).copy()
        df["text"] = self._build_text(df)

        # Encode labels
        self.label_encoder = LabelEncoder()
        y = self.label_encoder.fit_transform(df["category"].str.strip())
        X = df["text"].values

        # Split
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y if len(df) >= 20 else None
        )

        # Build pipeline
        self.pipeline = Pipeline([
            ("tfidf", TfidfVectorizer(
                ngram_range=(1, 2),
                max_features=20000,
                sublinear_tf=True,
                min_df=1,
            )),
            ("clf", LogisticRegression(
                max_iter=1000,
                solver="lbfgs",
                random_state=42,
            )),
        ])

        self.pipeline.fit(X_train, y_train)
        y_pred = self.pipeline.predict(X_test)

        acc = accuracy_score(y_test, y_pred)
        f1 = f1_score(y_test, y_pred, average="weighted", zero_division=0)

        self.is_trained = True
        self.metadata = {
            "accuracy": float(acc),
            "f1_score": float(f1),
            "samples": len(df),
            "trained_at": datetime.now(timezone.utc).isoformat(),
            "categories": self.label_encoder.classes_.tolist(),
        }

        return {**self.metadata}

    def predict(self, text: str) -> tuple[str, float, dict[str, float]]:
        """Returns (category, confidence, all_scores)."""
        if not self.is_trained or self.pipeline is None or self.label_encoder is None:
            raise RuntimeError("Model not trained")

        proba = self.pipeline.predict_proba([text])[0]
        classes = self.label_encoder.classes_
        idx = int(np.argmax(proba))
        confidence = float(proba[idx])
        category = str(classes[idx])
        all_scores = {str(cls): float(p) for cls, p in zip(classes, proba)}

        return category, confidence, all_scores

    def save(self) -> None:
        self.model_dir.mkdir(parents=True, exist_ok=True)
        if self.pipeline and self.label_encoder:
            joblib.dump(
                {"pipeline": self.pipeline, "label_encoder": self.label_encoder},
                self.model_dir / self.MODEL_FILE,
            )
        with open(self.model_dir / self.META_FILE, "w") as f:
            json.dump(self.metadata, f, indent=2)

    def load(self) -> None:
        model_path = self.model_dir / self.MODEL_FILE
        meta_path = self.model_dir / self.META_FILE

        if not model_path.exists():
            raise FileNotFoundError(f"No model at {model_path}")

        data = joblib.load(model_path)
        self.pipeline = data["pipeline"]
        self.label_encoder = data["label_encoder"]
        self.is_trained = True

        if meta_path.exists():
            with open(meta_path) as f:
                self.metadata = json.load(f)