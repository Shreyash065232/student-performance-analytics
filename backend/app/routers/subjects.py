from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.subject import SubjectCreate, SubjectResponse
from app.services import subject_service

router = APIRouter(prefix="/subjects", tags=["Subjects"])


@router.get("/", response_model=list[SubjectResponse])
def list_subjects(
    semester: int | None = Query(None, ge=1, le=8),
    department: str | None = None,
    db: Session = Depends(get_db),
):
    return subject_service.list_subjects(db, semester, department)


@router.post("/", response_model=SubjectResponse, status_code=201)
def add_subject(subject: SubjectCreate, db: Session = Depends(get_db)):
    return subject_service.create_subject(db, subject)


@router.put("/{subject_id}", response_model=SubjectResponse)
def edit_subject(subject_id: int, subject: SubjectCreate, db: Session = Depends(get_db)):
    return subject_service.update_subject(db, subject_id, subject)


@router.delete("/{subject_id}")
def remove_subject(subject_id: int, db: Session = Depends(get_db)):
    subject_service.delete_subject(db, subject_id)
    return {"message": "Subject deleted."}
