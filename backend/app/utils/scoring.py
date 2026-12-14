"""Scoring rules used by the whole project.

If you change a rule here, also change it in ml/train.py (same numbers).
"""

# How much each part counts in a subject's final percentage.
WEIGHTS = {
    "internal": 0.15,
    "assignment": 0.10,
    "practical": 0.15,
    "midterm": 0.20,
    "final_exam": 0.40,
}

# A student passes when the final percentage is at least this value.
PASS_MARK = 40.0


def weighted_percentage(internal, assignment, practical, midterm, final_exam=None):
    """Subject percentage out of 100.

    If the final exam is not written yet, the other parts are scaled to 100
    so you can still see a "score so far".
    """
    partial = (
        internal * WEIGHTS["internal"]
        + assignment * WEIGHTS["assignment"]
        + practical * WEIGHTS["practical"]
        + midterm * WEIGHTS["midterm"]
    )
    if final_exam is None:
        return partial / (1 - WEIGHTS["final_exam"])
    return partial + final_exam * WEIGHTS["final_exam"]


def risk_from_probability(pass_probability_percent: float) -> str:
    """High below 40, Medium 40 to 70, Low above 70."""
    if pass_probability_percent < 40:
        return "High"
    if pass_probability_percent <= 70:
        return "Medium"
    return "Low"
