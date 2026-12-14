from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.student import FilterOptions, StudentCreate, StudentOut, StudentPage
from app.services import prediction_service, student_service

router = APIRouter(prefix="/students", tags=["Students"])


@router.post("/", response_model=StudentOut, status_code=201)
def add_student(student: StudentCreate, db: Session = Depends(get_db)):
    created = student_service.create_student(db, student)
    return student_service.get_student_out(db, created.id)


@router.get("/", response_model=StudentPage)
def list_students(
    search: str | None = Query(None, description="Name, roll number or email"),
    department: str | None = None,
    semester: int | None = Query(None, ge=1, le=8),
    risk: Literal["Low", "Medium", "High", "Unknown"] | None = None,
    sort_by: Literal[
        "name", "roll_number", "semester", "attendance", "study_hours", "backlogs", "score", "risk"
    ] = "name",
    order: Literal["asc", "desc"] = "asc",
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return student_service.list_students(
        db, search, department, semester, risk, sort_by, order, page, page_size
    )


@router.get("/filters/options", response_model=FilterOptions)
def filter_options(db: Session = Depends(get_db)):
    return student_service.filter_options(db)


@router.get("/{student_id}", response_model=StudentOut)
def read_student(student_id: int, db: Session = Depends(get_db)):
    return student_service.get_student_out(db, student_id)


@router.put("/{student_id}", response_model=StudentOut)
def edit_student(student_id: int, student: StudentCreate, db: Session = Depends(get_db)):
    student_service.update_student(db, student_id, student)

    prediction_service.refresh_quietly(db, student_id)
    return student_service.get_student_out(db, student_id)


@router.delete("/{student_id}")
def remove_student(student_id: int, db: Session = Depends(get_db)):
    info = student_service.delete_student(db, student_id)
    return {"message": f"{info['name']} was deleted.", **info}
