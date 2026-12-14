from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.marks import Mark
from app.models.subject import Subject
from app.schemas.subject import SubjectCreate
from app.utils.errors import ServiceError


def list_subjects(db: Session, semester: int | None = None, department: str | None = None):
    stmt = select(Subject).order_by(Subject.department, Subject.semester, Subject.name)
    if semester:
        stmt = stmt.where(Subject.semester == semester)
    if department:
        stmt = stmt.where(Subject.department == department)
    return db.scalars(stmt).all()


def create_subject(db: Session, data: SubjectCreate) -> Subject:
    subject = Subject(**data.model_dump())
    db.add(subject)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ServiceError(409, "A subject with this code already exists.")
    db.refresh(subject)
    return subject


def update_subject(db: Session, subject_id: int, data: SubjectCreate) -> Subject:
    subject = db.get(Subject, subject_id)
    if subject is None:
        raise ServiceError(404, "Subject not found.")
    for key, value in data.model_dump().items():
        setattr(subject, key, value)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ServiceError(409, "A subject with this code already exists.")
    db.refresh(subject)
    return subject


def delete_subject(db: Session, subject_id: int) -> dict:
    subject = db.get(Subject, subject_id)
    if subject is None:
        raise ServiceError(404, "Subject not found.")
    used = db.scalar(select(func.count()).select_from(Mark).where(Mark.subject_id == subject_id))
    if used:
        raise ServiceError(
            409, f"This subject has marks for {used} student(s). Delete those marks first."
        )
    db.delete(subject)
    db.commit()
    return {"id": subject_id}
