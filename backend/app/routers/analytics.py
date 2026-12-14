from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.services import analytics_service

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/overview")
def overview(db: Session = Depends(get_db)):
    return analytics_service.overview(db)


@router.get("/performance")
def performance(db: Session = Depends(get_db)):
    return analytics_service.performance(db)


@router.get("/attendance")
def attendance(db: Session = Depends(get_db)):
    return analytics_service.attendance(db)


@router.get("/risk")
def risk(db: Session = Depends(get_db)):
    return analytics_service.risk(db)
