"""Loads the saved model and turns numbers into a prediction.

Training happens offline in ml/train.py. This file only LOADS the model.
The model is loaded once and kept in memory.
"""

import subprocess
import sys
import threading
from pathlib import Path

import joblib
import pandas as pd

from app.utils.scoring import risk_from_probability

ML_DIR = Path(__file__).resolve().parent
MODEL_PATH = ML_DIR / "model.joblib"
TRAIN_SCRIPT = ML_DIR.parents[2] / "ml" / "train.py"  # <project>/ml/train.py

_bundle = None
_lock = threading.Lock()

# Friendly names for the 8 inputs
LABELS = {
    "attendance": "Attendance",
    "study_hours": "Study hours per week",
    "internal": "Internal marks",
    "assignment": "Assignment marks",
    "practical": "Practical marks",
    "midterm": "Midterm marks",
    "previous_semester_percentage": "Previous semester result",
    "backlogs": "Backlogs",
}


class ModelNotReady(Exception):
    pass


def _train_now():
    if not TRAIN_SCRIPT.exists():
        raise ModelNotReady(
            "Model file not found and ml/train.py is missing. Run: python ml/train.py"
        )
    result = subprocess.run(
        [sys.executable, str(TRAIN_SCRIPT)], capture_output=True, text=True
    )
    if result.returncode != 0:
        raise ModelNotReady("Training failed:\n" + result.stderr[-800:])


def load_model():
    """Load once. If the file is missing or from another scikit-learn version, train again."""
    global _bundle
    if _bundle is not None:
        return _bundle
    with _lock:
        if _bundle is not None:
            return _bundle
        if not MODEL_PATH.exists():
            print("[ml] model.joblib not found. Training a new model (takes a few seconds)...")
            _train_now()
        try:
            _bundle = joblib.load(MODEL_PATH)
        except Exception:
            print("[ml] Could not read the saved model. Training again...")
            _train_now()
            _bundle = joblib.load(MODEL_PATH)
    return _bundle


def model_info() -> dict:
    bundle = load_model()
    info = {k: bundle[k] for k in (
        "model_name", "metrics", "all_metrics", "rows_used", "trained_at", "data_note",
    )}
    info["features"] = [{"name": f, "label": LABELS[f]} for f in bundle["feature_names"]]
    return info


def _factors(bundle, row: pd.DataFrame) -> list[dict]:
    """How much did each input push the pass chance up or down?

    Uses the logistic regression: coefficient x (value - average) / spread.
    """
    explainer = bundle["explainer"]
    scaler = explainer.named_steps["scale"]
    coefs = explainer.named_steps["clf"].coef_[0]
    names = bundle["feature_names"]

    z = (row[names].to_numpy()[0] - scaler.mean_) / scaler.scale_
    contributions = coefs * z
    biggest = max(abs(contributions).max(), 1e-9)

    factors = []
    for name, value, c in zip(names, row[names].to_numpy()[0], contributions):
        factors.append(
            {
                "feature": name,
                "label": LABELS[name],
                "value": round(float(value), 1),
                "effect": "helps" if c >= 0 else "hurts",
                "strength": round(float(abs(c) / biggest * 100), 1),
            }
        )
    factors.sort(key=lambda f: f["strength"], reverse=True)
    return factors


def _reasons_and_advice(f: dict, pass_probability: float) -> tuple[list[str], list[str]]:
    """Simple rules that turn numbers into sentences a teacher can read."""
    reasons, advice = [], []

    if f["attendance"] < 75:
        reasons.append(f"Attendance is {f['attendance']:.0f}%, below the usual 75% requirement.")
        advice.append("Speak with the student about missed classes. Aim for 75% or more.")
    if f["study_hours"] < 8:
        reasons.append(f"Studies only {f['study_hours']:.0f} hours per week.")
        advice.append("Suggest a simple weekly study plan of 10 hours or more.")
    if f["internal"] < 50:
        reasons.append(f"Internal marks are low (average {f['internal']:.0f}).")
    if f["midterm"] < 50:
        reasons.append(f"Midterm marks are low (average {f['midterm']:.0f}).")
    if f["internal"] < 50 or f["midterm"] < 50:
        advice.append("Offer extra practice or a doubt-clearing session for the weak subjects.")
    if f["assignment"] < 50:
        reasons.append(f"Assignment marks are low (average {f['assignment']:.0f}).")
        advice.append("Check for pending or missed assignments.")
    if f["practical"] < 50:
        reasons.append(f"Practical marks are low (average {f['practical']:.0f}).")
    if f["backlogs"] >= 2:
        reasons.append(f"Has {int(f['backlogs'])} backlogs from earlier semesters.")
        advice.append("Plan a schedule to clear the backlogs step by step.")
    elif f["backlogs"] == 1:
        reasons.append("Has 1 backlog from an earlier semester.")
    if f["previous_semester_percentage"] < 50:
        reasons.append(
            f"Previous semester result was {f['previous_semester_percentage']:.0f}%, which is low."
        )
        advice.append("Review the topics that went wrong last semester.")
    elif f["midterm"] < f["previous_semester_percentage"] - 15:
        reasons.append("Midterm marks dropped a lot compared with the previous semester.")

    if not reasons:
        if pass_probability >= 70:
            reasons.append("No warning signs found. All main numbers look healthy.")
        else:
            reasons.append("No single weak area stands out, but the numbers are only average.")
    if not advice:
        advice.append(
            "No action needed right now. Keep checking after the next exam."
            if pass_probability >= 70
            else "Keep an eye on this student and check again after the next exam."
        )
    return reasons, advice


def predict(features: dict) -> dict:
    """features: dict with the 8 names in FEATURES. Returns a plain dict."""
    bundle = load_model()
    names = bundle["feature_names"]
    row = pd.DataFrame([[float(features[n]) for n in names]], columns=names)

    model = bundle["model"]
    pass_index = list(model.classes_).index(1)
    pass_probability = round(float(model.predict_proba(row)[0][pass_index]) * 100, 1)

    clean = {n: round(float(features[n]), 2) for n in names}
    reasons, advice = _reasons_and_advice(clean, pass_probability)

    return {
        "pass_probability": pass_probability,
        "predicted_result": "Pass" if pass_probability >= 50 else "Fail",
        "risk_level": risk_from_probability(pass_probability),
        "reasons": reasons,
        "suggestions": advice,
        "factors": _factors(bundle, row),
        "features": clean,
    }
