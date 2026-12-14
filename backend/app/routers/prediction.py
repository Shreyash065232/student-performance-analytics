from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.ml import predictor
from app.schemas.prediction import (
    PredictionResponse,
    PredictionResult,
    PredictRequest,
    RefreshAllResponse,
    WhatIfInput,
)
from app.services import prediction_service

router = APIRouter(prefix="/predict", tags=["Prediction"])


def _model_guard():
    try:
        predictor.load_model()
    except predictor.ModelNotReady as error:
        raise HTTPException(status_code=503, detail=str(error))


@router.post("/", response_model=PredictionResponse)
def predict_student(data: PredictRequest, db: Session = Depends(get_db)):
    """Predict for a saved student (uses their marks) and save the result."""
    _model_guard()
    return prediction_service.predict_for_student(db, data.student_id)


@router.post("/what-if", response_model=PredictionResult)
def predict_what_if(data: WhatIfInput):
    """Try any numbers. Nothing is saved."""
    _model_guard()
    return predictor.predict(data.model_dump())


@router.post("/refresh-all", response_model=RefreshAllResponse)
def refresh_all(db: Session = Depends(get_db)):
    """Re-run predictions for every student who has marks."""
    _model_guard()
    return prediction_service.refresh_all(db)


@router.get("/model-info")
def model_info():
    _model_guard()
    return predictor.model_info()


@router.get("/student/{student_id}/history", response_model=list[PredictionResponse])
def student_history(student_id: int, db: Session = Depends(get_db)):
    return prediction_service.history(db, student_id)
