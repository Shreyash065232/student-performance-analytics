from math import ceil

from sqlalchemy import asc, case, desc, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.marks import Mark
from app.models.prediction import Prediction
from app.models.student import Student
from app.schemas.student import StudentCreate, StudentOut
from app.utils.errors import ServiceError
from app.utils.scoring import WEIGHTS


def _percentage_expression():
    """SQL version of weighted_percentage() so the database can average it."""
    partial = (
        Mark.internal * WEIGHTS["internal"]
        + Mark.assignment * WEIGHTS["assignment"]
        + Mark.practical * WEIGHTS["practical"]
        + Mark.midterm * WEIGHTS["midterm"]
    )
    full = partial + Mark.final_exam * WEIGHTS["final_exam"]
    return case(
        (Mark.final_exam.is_not(None), full),
        else_=partial / (1 - WEIGHTS["final_exam"]),
    )


def _scores_subquery():
    return (
        select(
            Mark.student_id.label("student_id"),
            func.avg(_percentage_expression()).label("score"),
        )
        .group_by(Mark.student_id)
        .subquery()
    )


def _latest_prediction_subquery():
    latest_ids = (
        select(func.max(Prediction.id).label("pid"))
        .group_by(Prediction.student_id)
        .subquery()
    )
    return (
        select(
            Prediction.student_id.label("student_id"),
            Prediction.risk_level.label("risk_level"),
            Prediction.pass_probability.label("pass_probability"),
        )
        .join(latest_ids, Prediction.id == latest_ids.c.pid)
        .subquery()
    )


def _base_query():
    scores = _scores_subquery()
    preds = _latest_prediction_subquery()
    stmt = (
        select(Student, scores.c.score, preds.c.risk_level, preds.c.pass_probability)
        .outerjoin(scores, scores.c.student_id == Student.id)
        .outerjoin(preds, preds.c.student_id == Student.id)
    )
    return stmt, scores, preds


def _to_out(row) -> StudentOut:
    student, score, risk, probability = row
    out = StudentOut.model_validate(student)
    out.overall_score = round(score, 1) if score is not None else None
    out.risk_level = risk
    out.pass_probability = round(probability, 1) if probability is not None else None
    return out


# ---------- Create / read / update / delete ----------

def create_student(db: Session, student: StudentCreate) -> Student:
    new_student = Student(**student.model_dump())
    db.add(new_student)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ServiceError(409, "Roll number or email already exists.")
    db.refresh(new_student)
    return new_student


def get_student_out(db: Session, student_id: int) -> StudentOut:
    stmt, _, _ = _base_query()
    row = db.execute(stmt.where(Student.id == student_id)).first()
    if row is None:
        raise ServiceError(404, "Student not found.")
    return _to_out(row)


def update_student(db: Session, student_id: int, student: StudentCreate) -> Student:
    existing = db.get(Student, student_id)
    if existing is None:
        raise ServiceError(404, "Student not found.")

    for key, value in student.model_dump().items():
        setattr(existing, key, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ServiceError(409, "Roll number or email already exists.")
    db.refresh(existing)
    return existing


def delete_student(db: Session, student_id: int) -> dict:
    existing = db.get(Student, student_id)
    if existing is None:
        raise ServiceError(404, "Student not found.")
    info = {"id": existing.id, "name": existing.name, "roll_number": existing.roll_number}
    db.delete(existing)
    db.commit()
    return info


# ---------- List with search, filter, sort, pages ----------

SORT_OPTIONS = {
    "name": lambda s, p: Student.name,
    "roll_number": lambda s, p: Student.roll_number,
    "semester": lambda s, p: Student.semester,
    "attendance": lambda s, p: Student.attendance_percentage,
    "study_hours": lambda s, p: Student.study_hours_per_week,
    "backlogs": lambda s, p: Student.backlogs,
    "score": lambda s, p: s.c.score,
    "risk": lambda s, p: p.c.pass_probability,  # lowest chance first = riskiest first
}


def list_students(
    db: Session,
    search: str | None,
    department: str | None,
    semester: int | None,
    risk: str | None,
    sort_by: str,
    order: str,
    page: int,
    page_size: int,
) -> dict:
    stmt, scores, preds = _base_query()

    if search:
        like = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Student.name.ilike(like),
                Student.roll_number.ilike(like),
                Student.email.ilike(like),
            )
        )
    if department:
        stmt = stmt.where(Student.department == department)
    if semester:
        stmt = stmt.where(Student.semester == semester)
    if risk:
        if risk == "Unknown":
            stmt = stmt.where(preds.c.risk_level.is_(None))
        else:
            stmt = stmt.where(preds.c.risk_level == risk)

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0

    sort_column = SORT_OPTIONS.get(sort_by, SORT_OPTIONS["name"])(scores, preds)
    direction = desc if order == "desc" else asc
    # "is NULL" first so students without a value always go to the end (works in MySQL too)
    stmt = stmt.order_by(sort_column.is_(None), direction(sort_column), Student.id)
    stmt = stmt.limit(page_size).offset((page - 1) * page_size)

    rows = db.execute(stmt).all()
    return {
        "items": [_to_out(r) for r in rows],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": max(1, ceil(total / page_size)),
    }


def filter_options(db: Session) -> dict:
    departments = db.scalars(select(Student.department).distinct().order_by(Student.department)).all()
    semesters = db.scalars(select(Student.semester).distinct().order_by(Student.semester)).all()
    return {"departments": list(departments), "semesters": list(semesters)}
