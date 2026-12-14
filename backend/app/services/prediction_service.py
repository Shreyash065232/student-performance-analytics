from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.ml import predictor
from app.models.prediction import Prediction
from app.models.student import Student
from app.services.mark_service import get_student_marks
from app.utils.errors import ServiceError


def _average(values: list[float]) -> float:
    return sum(values) / len(values)


def build_features(student: Student, marks: list) -> dict:
    """Turn one student + their marks into the 8 numbers the model needs.

    Marks are averaged over all subjects. The final exam is NOT used.
    """
    if not marks:
        raise ServiceError(
            422, "This student has no marks yet. Add marks first, then run the prediction."
        )

    internal = _average([m.internal for m in marks])
    midterm = _average([m.midterm for m in marks])

    previous = student.previous_semester_percentage
    if previous is None:
        # Not entered: use the average of internal and midterm as a fair guess
        previous = (internal + midterm) / 2

    return {
        "attendance": student.attendance_percentage,
        "study_hours": student.study_hours_per_week,
        "internal": internal,
        "assignment": _average([m.assignment for m in marks]),
        "practical": _average([m.practical for m in marks]),
        "midterm": midterm,
        "previous_semester_percentage": previous,
        "backlogs": student.backlogs or 0,
    }


def _latest(db: Session, student_id: int) -> Prediction | None:
    return db.scalar(
        select(Prediction)
        .where(Prediction.student_id == student_id)
        .order_by(Prediction.id.desc())
        .limit(1)
    )


def predict_for_student(db: Session, student_id: int) -> Prediction:
    """Run the model for one student and save the result.

    If nothing changed since the last prediction, the old one is returned
    (so the history does not fill up with identical rows).
    """
    student = db.get(Student, student_id)
    if student is None:
        raise ServiceError(404, "Student not found.")

    features = build_features(student, get_student_marks(db, student_id))
    result = predictor.predict(features)

    last = _latest(db, student_id)
    if last is not None and last.features == result["features"]:
        return last

    row = Prediction(student_id=student_id, **result)
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def refresh_quietly(db: Session, student_id: int) -> None:
    """Used after marks/student changes. Never raises, never blocks the save."""
    try:
        predict_for_student(db, student_id)
    except Exception:
        db.rollback()


def refresh_all(db: Session) -> dict:
    ids = db.scalars(select(Student.id)).all()
    updated = skipped = 0
    for student_id in ids:
        try:
            predict_for_student(db, student_id)
            updated += 1
        except ServiceError:
            skipped += 1
    return {"updated": updated, "skipped_without_marks": skipped}


def history(db: Session, student_id: int):
    if db.get(Student, student_id) is None:
        raise ServiceError(404, "Student not found.")
    return db.scalars(
        select(Prediction)
        .where(Prediction.student_id == student_id)
        .order_by(Prediction.id.desc())
    ).all()


def count_predictions(db: Session) -> int:
    return db.scalar(select(func.count()).select_from(Prediction)) or 0
