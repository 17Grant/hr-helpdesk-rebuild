#!/usr/bin/env python3
"""Standalone training script.

Usage:
    python train.py                        # Use default data/training_data.csv
    python train.py --data custom.csv      # Use custom CSV
    python train.py --evaluate             # Print detailed evaluation
"""
import argparse
import sys
from pathlib import Path

import pandas as pd
from sklearn.metrics import classification_report

sys.path.insert(0, str(Path(__file__).parent))
from model import HRTicketClassifier


def main():
    parser = argparse.ArgumentParser(description="Train HR ticket classifier")
    parser.add_argument("--data", default="./data/training_data.csv", help="Path to CSV")
    parser.add_argument("--model-dir", default="./models", help="Output directory")
    parser.add_argument("--evaluate", action="store_true", help="Print classification report")
    args = parser.parse_args()

    csv_path = Path(args.data)
    if not csv_path.exists():
        print(f"❌ Data file not found: {csv_path}")
        sys.exit(1)

    print(f"📂 Loading data from {csv_path}...")
    df = pd.read_csv(csv_path)
    print(f"   Rows: {len(df)}, Categories: {df['category'].nunique()}")
    print(f"   Distribution:\n{df['category'].value_counts().to_string()}\n")

    clf = HRTicketClassifier(model_dir=args.model_dir)
    result = clf.train(df)
    clf.save()

    print("─" * 50)
    print(f"✅ Training complete!")
    print(f"   Accuracy : {result['accuracy']:.3f} ({result['accuracy']*100:.1f}%)")
    print(f"   F1 Score : {result['f1_score']:.3f}")
    print(f"   Samples  : {result['samples']}")
    print(f"   Categories: {', '.join(result['categories'])}")
    print(f"   Saved to : {args.model_dir}")

    if args.evaluate and clf.pipeline and clf.label_encoder:
        df["text"] = df["title"].fillna("") + " " + df["description"].fillna("")
        y_true = clf.label_encoder.transform(df["category"].str.strip())
        y_pred = clf.pipeline.predict(df["text"].values)
        print("\n📊 Classification Report (train set):")
        print(classification_report(y_true, y_pred, target_names=clf.label_encoder.classes_))


if __name__ == "__main__":
    main()
