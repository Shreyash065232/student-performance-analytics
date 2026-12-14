from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.marks import MarkCreate, MarkResponse
from app.services import mark_service, prediction_service

router = APIRouter(prefix="/marks", tags=["Marks"])


@router.post("/", response_model=MarkResponse, status_code=201)
def add_mark(mark: MarkCreate, db: Session = Depends(get_db)):
    created = mark_service.create_mark(db, mark)
    # New marks may change the risk, so update the prediction
    prediction_service.refresh_quietly(db, created.student_id)
    return created


@router.get("/", response_model=list[MarkResponse])
def list_marks(db: Session = Depends(get_db)):
    return mark_service.get_marks(db)


@router.get("/student/{student_id}", response_model=list[MarkResponse])
def list_student_marks(student_id: int, db: Session = Depends(get_db)):
    return mark_service.get_student_marks(db, student_id)


@router.get("/{mark_id}", response_model=MarkResponse)
def read_mark(mark_id: int, db: Session = Depends(get_db)):
    mark = mark_service.get_mark(db, mark_id)
    if mark is None:
        raise HTTPException(status_code=404, detail="Marks not found.")
    return mark


@router.put("/{mark_id}", response_model=MarkResponse)
def edit_mark(mark_id: int, mark: MarkCreate, db: Session = Depends(get_db)):
    result = mark_service.update_mark(db, mark_id, mark)
    prediction_service.refresh_quietly(db, result.student_id)
    return result


@router.delete("/{mark_id}")
def remove_mark(mark_id: int, db: Session = Depends(get_db)):
    removed = mark_service.delete_mark(db, mark_id)
    prediction_service.refresh_quietly(db, removed.student_id)
    return {"message": "Marks deleted successfully."}
