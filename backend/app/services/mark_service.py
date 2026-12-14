from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.models.marks import Mark
from app.models.student import Student
from app.models.subject import Subject
from app.schemas.marks import MarkCreate
from app.utils.errors import ServiceError


def _check_links(db: Session, student_id: int, subject_id: int):
    if db.get(Student, student_id) is None:
        raise ServiceError(404, "Student not found.")
    if db.get(Subject, subject_id) is None:
        raise ServiceError(404, "Subject not found.")


def create_mark(db: Session, mark: MarkCreate) -> Mark:
    _check_links(db, mark.student_id, mark.subject_id)
    new_mark = Mark(**mark.model_dump())
    db.add(new_mark)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ServiceError(409, "Marks for this student and subject already exist. Edit them instead.")
    db.refresh(new_mark)
    return new_mark


def get_marks(db: Session):
    return db.scalars(select(Mark).options(joinedload(Mark.subject))).all()


def get_mark(db: Session, mark_id: int) -> Mark | None:
    return db.get(Mark, mark_id)


def get_student_marks(db: Session, student_id: int):
    stmt = (
        select(Mark)
        .options(joinedload(Mark.subject))
        .where(Mark.student_id == student_id)
        .join(Subject)
        .order_by(Subject.name)
    )
    return db.scalars(stmt).all()


def update_mark(db: Session, mark_id: int, mark: MarkCreate) -> Mark:
    existing = db.get(Mark, mark_id)
    if existing is None:
        raise ServiceError(404, "Marks not found.")
    _check_links(db, mark.student_id, mark.subject_id)

    for key, value in mark.model_dump().items():
        setattr(existing, key, value)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ServiceError(409, "Marks for this student and subject already exist.")
    db.refresh(existing)
    return existing


def delete_mark(db: Session, mark_id: int) -> Mark:
    existing = db.get(Mark, mark_id)
    if existing is None:
        raise ServiceError(404, "Marks not found.")
    db.delete(existing)
    db.commit()
    return existing
