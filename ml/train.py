"""Train the pass/fail model.

Run from the project root:

    python ml/train.py

What it does (the same steps as the blueprint):
  1. Make a synthetic college dataset (clearly NOT real student data).
  2. Split into train and test sets.
  3. Train two models: Logistic Regression (baseline) and Random Forest.
  4. Compare them on the test set.
  5. Save everything to backend/app/ml/model.joblib.

Important: the final exam mark is NOT an input. It is only used to decide
who passed (the "answer"). If the model could see it, it would just copy it.
This is called data leakage.
"""

from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "ml" / "data" / "synthetic_students.csv"
MODEL_PATH = ROOT / "backend" / "app" / "ml" / "model.joblib"


FEATURES = [
    "attendance",
    "study_hours",
    "internal",
    "assignment",
    "practical",
    "midterm",
    "previous_semester_percentage",
    "backlogs",
]

WEIGHTS = {"internal": 0.15, "assignment": 0.10, "practical": 0.15, "midterm": 0.20, "final_exam": 0.40}
PASS_MARK = 40.0


def make_dataset(n: int = 3000, seed: int = 42) -> pd.DataFrame:
    """Create fake but realistic students.

    Every student has a hidden "ability". Better ability means better marks,
    attendance and study hours, plus random noise so nothing is perfect.
    """
    rng = np.random.default_rng(seed)
    ability = rng.normal(0, 1, n)

    def clip(values, low=0, high=100):
        return np.clip(values, low, high)

    attendance = clip(72 + 9 * ability + rng.normal(0, 10, n), 25, 100)
    study_hours = clip(11 + 3.5 * ability + rng.normal(0, 4, n), 0, 40)
    internal = clip(56 + 14 * ability + rng.normal(0, 8, n))
    assignment = clip(62 + 12 * ability + rng.normal(0, 10, n))
    practical = clip(65 + 11 * ability + rng.normal(0, 9, n))
    midterm = clip(54 + 16 * ability + rng.normal(0, 10, n))
    previous = clip(58 + 13 * ability + rng.normal(0, 8, n))
    backlogs = rng.poisson(np.clip(0.9 - 0.8 * ability, 0.02, 4))
    backlogs = np.clip(backlogs, 0, 8).astype(int)

    final_exam = clip(
        50
        + 15 * ability
        + 0.20 * (attendance - 72)
        + 0.60 * (study_hours - 11)
        - 2.0 * backlogs
        + rng.normal(0, 9, n)
    )

    overall = (
        internal * WEIGHTS["internal"]
        + assignment * WEIGHTS["assignment"]
        + practical * WEIGHTS["practical"]
        + midterm * WEIGHTS["midterm"]
        + final_exam * WEIGHTS["final_exam"]
    )

    return pd.DataFrame(
        {
            "attendance": attendance.round(1),
            "study_hours": study_hours.round(1),
            "internal": internal.round(1),
            "assignment": assignment.round(1),
            "practical": practical.round(1),
            "midterm": midterm.round(1),
            "previous_semester_percentage": previous.round(1),
            "backlogs": backlogs,
            "final_exam": final_exam.round(1),  # NOT a feature. Only used for the answer.
            "overall_percentage": overall.round(1),
            "passed": (overall >= PASS_MARK).astype(int),  # 1 = pass, 0 = fail
        }
    )


def evaluate(model, X_test, y_test) -> dict:
    proba = model.predict_proba(X_test)[:, 1]
    pred = (proba >= 0.5).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_test, pred, labels=[0, 1]).ravel()
    return {
        "accuracy": round(float(accuracy_score(y_test, pred)), 4),
        # We care most about FAIL students, so precision/recall are for class 0.
        "fail_precision": round(float(precision_score(y_test, pred, pos_label=0, zero_division=0)), 4),
        "fail_recall": round(float(recall_score(y_test, pred, pos_label=0, zero_division=0)), 4),
        "f1": round(float(f1_score(y_test, pred, pos_label=0, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_test, proba)), 4),
        "confusion_matrix": {
            "true_fail_found": int(tn),
            "pass_wrongly_flagged_fail": int(fp),
            "fail_missed": int(fn),
            "true_pass": int(tp),
        },
    }


def main():
    print("1. Making dataset...")
    df = make_dataset()
    DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(DATA_PATH, index=False)
    print(f"   {len(df)} students. Pass rate: {df['passed'].mean():.0%}. Saved to {DATA_PATH}")

    X = df[FEATURES]
    y = df["passed"]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    print("2. Training models...")
    logistic = Pipeline(
        [("scale", StandardScaler()), ("clf", LogisticRegression(max_iter=1000))]
    )
    forest = Pipeline(
        [("clf", RandomForestClassifier(n_estimators=200, max_depth=8, min_samples_leaf=5, random_state=42))]
    )
    logistic.fit(X_train, y_train)
    forest.fit(X_train, y_train)

    print("3. Comparing on the test set...")
    results = {
        "Logistic Regression": evaluate(logistic, X_test, y_test),
        "Random Forest": evaluate(forest, X_test, y_test),
    }
    for name, m in results.items():
        print(f"   {name}: accuracy={m['accuracy']}  fail_recall={m['fail_recall']}  roc_auc={m['roc_auc']}")

    use_forest = results["Random Forest"]["roc_auc"] > results["Logistic Regression"]["roc_auc"] + 0.01
    chosen_name = "Random Forest" if use_forest else "Logistic Regression"
    chosen_model = forest if use_forest else logistic
    print(f"4. Chosen model: {chosen_name}")


    scaler = logistic.named_steps["scale"]
    bundle = {
        "model": chosen_model,
        "model_name": chosen_name,
        "explainer": logistic,
        "feature_names": FEATURES,
        "feature_means": {f: float(scaler.mean_[i]) for i, f in enumerate(FEATURES)},
        "metrics": results[chosen_name],
        "all_metrics": results,
        "rows_used": int(len(df)),
        "trained_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "sklearn_version": sklearn.__version__,
        "data_note": "Synthetic data generated by ml/train.py. Not real students.",
    }
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(bundle, MODEL_PATH)
    print(f"5. Saved to {MODEL_PATH}")


if __name__ == "__main__":
    main()
