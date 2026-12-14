"""Numbers for the dashboard and charts.

Data is small, so we load it into Python and calculate with simple loops.
This is easy to read. For millions of rows you would move this into SQL.
"""

from collections import defaultdict

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.models.marks import Mark
from app.models.prediction import Prediction
from app.models.student import Student
from app.utils.scoring import PASS_MARK


def _mean(values):
    values = [v for v in values if v is not None]
    return round(sum(values) / len(values), 1) if values else None


def _load(db: Session):
    """Returns students, marks grouped by student, and the latest prediction per student."""
    students = db.scalars(select(Student).order_by(Student.id)).all()

    marks_by_student = defaultdict(list)
    for m in db.scalars(select(Mark).options(joinedload(Mark.subject))).all():
        marks_by_student[m.student_id].append(m)

    latest_ids = select(func.max(Prediction.id)).group_by(Prediction.student_id)
    predictions = {
        p.student_id: p
        for p in db.scalars(select(Prediction).where(Prediction.id.in_(latest_ids))).all()
    }
    return students, marks_by_student, predictions


def _student_score(marks):
    """Average subject percentage ("score so far" if the final exam is not written)."""
    return _mean([m.weighted_percentage for m in marks])


def _student_result(marks):
    """Final result: only for students whose final exams are all entered."""
    with_final = [m for m in marks if m.final_exam is not None]
    if not with_final or len(with_final) != len(marks):
        return None
    return sum(m.weighted_percentage for m in with_final) / len(with_final) >= PASS_MARK


def overview(db: Session) -> dict:
    students, marks_by_student, predictions = _load(db)

    scores = [_student_score(marks_by_student[s.id]) for s in students]
    results = [_student_result(marks_by_student[s.id]) for s in students]
    declared = [r for r in results if r is not None]

    risk_counts = {"High": 0, "Medium": 0, "Low": 0}
    for p in predictions.values():
        risk_counts[p.risk_level] += 1

    return {
        "total_students": len(students),
        "average_attendance": _mean([s.attendance_percentage for s in students]),
        "average_score": _mean(scores),
        "pass_rate": round(sum(declared) / len(declared) * 100, 1) if declared else None,
        "results_declared": len(declared),
        "high_risk": risk_counts["High"],
        "medium_risk": risk_counts["Medium"],
        "low_risk": risk_counts["Low"],
        "not_predicted": len(students) - len(predictions),
        "students_without_marks": sum(1 for s in students if not marks_by_student[s.id]),
    }


def performance(db: Session) -> dict:
    students, marks_by_student, _ = _load(db)

    # Score distribution
    buckets = [("Below 40", 0, 40), ("40-49", 40, 50), ("50-59", 50, 60), ("60-69", 60, 70),
               ("70-79", 70, 80), ("80-89", 80, 90), ("90-100", 90, 101)]
    distribution = []
    scores = [_student_score(marks_by_student[s.id]) for s in students]
    for label, low, high in buckets:
        distribution.append(
            {"range": label, "students": sum(1 for v in scores if v is not None and low <= v < high)}
        )

    # By department and by semester
    by_dept, by_sem = defaultdict(list), defaultdict(list)
    for s, score in zip(students, scores):
        by_dept[s.department].append((s, score))
        by_sem[s.semester].append(score)

    departments = [
        {
            "department": dept,
            "students": len(items),
            "average_score": _mean([sc for _, sc in items]),
            "average_attendance": _mean([st.attendance_percentage for st, _ in items]),
        }
        for dept, items in sorted(by_dept.items())
    ]
    semesters = [
        {"semester": sem, "students": len(vals), "average_score": _mean(vals)}
        for sem, vals in sorted(by_sem.items())
    ]

    # By subject
    by_subject = defaultdict(list)
    for marks in marks_by_student.values():
        for m in marks:
            by_subject[(m.subject_id, m.subject_name, m.subject_code)].append(m)
    subjects = []
    for (_, name, code), marks in by_subject.items():
        finals = [m for m in marks if m.final_exam is not None]
        subjects.append(
            {
                "subject": name,
                "code": code,
                "students": len(marks),
                "average_score": _mean([m.weighted_percentage for m in marks]),
                "pass_rate": round(
                    sum(1 for m in finals if m.weighted_percentage >= PASS_MARK) / len(finals) * 100, 1
                )
                if finals
                else None,
            }
        )
    subjects.sort(key=lambda x: (x["average_score"] is None, x["average_score"]))

    return {
        "distribution": distribution,
        "by_department": departments,
        "by_semester": semesters,
        "by_subject": subjects,
    }


def attendance(db: Session) -> dict:
    students, marks_by_student, _ = _load(db)

    points = []
    for s in students:
        score = _student_score(marks_by_student[s.id])
        if score is not None:
            points.append(
                {
                    "student_id": s.id,
                    "name": s.name,
                    "roll_number": s.roll_number,
                    "attendance": s.attendance_percentage,
                    "score": score,
                }
            )

    groups = [("Below 60%", 0, 60), ("60-74%", 60, 75), ("75-89%", 75, 90), ("90% and above", 90, 101)]
    bands = []
    for label, low, high in groups:
        in_band = [p for p in points if low <= p["attendance"] < high]
        bands.append(
            {
                "band": label,
                "students": len(in_band),
                "average_score": _mean([p["score"] for p in in_band]),
            }
        )
    return {"points": points, "bands": bands}


def risk(db: Session) -> dict:
    students, _, predictions = _load(db)

    counts = {"High": 0, "Medium": 0, "Low": 0}
    by_dept = defaultdict(lambda: {"High": 0, "Medium": 0, "Low": 0})
    at_risk = []

    for s in students:
        p = predictions.get(s.id)
        if p is None:
            continue
        counts[p.risk_level] += 1
        by_dept[s.department][p.risk_level] += 1
        if p.risk_level in ("High", "Medium"):
            at_risk.append(
                {
                    "student_id": s.id,
                    "name": s.name,
                    "roll_number": s.roll_number,
                    "department": s.department,
                    "semester": s.semester,
                    "pass_probability": p.pass_probability,
                    "risk_level": p.risk_level,
                    "main_reason": p.reasons[0] if p.reasons else "",
                }
            )
    at_risk.sort(key=lambda x: x["pass_probability"])

    return {
        "counts": counts,
        "by_department": [{"department": d, **c} for d, c in sorted(by_dept.items())],
        "at_risk": at_risk[:10],
        "at_risk_total": len(at_risk),
    }
