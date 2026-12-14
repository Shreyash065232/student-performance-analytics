from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class WhatIfInput(BaseModel):
    """The 8 numbers the model needs. Same names used in ml/train.py."""

    attendance: float = Field(ge=0, le=100)
    study_hours: float = Field(ge=0, le=100)
    internal: float = Field(ge=0, le=100)
    assignment: float = Field(ge=0, le=100)
    practical: float = Field(ge=0, le=100)
    midterm: float = Field(ge=0, le=100)
    previous_semester_percentage: float = Field(ge=0, le=100)
    backlogs: int = Field(ge=0, le=50)


class Factor(BaseModel):
    feature: str
    label: str
    value: float
    effect: str  # "helps" or "hurts"
    strength: float  # 0 to 100, how strong the effect is compared with the others


class PredictionResult(BaseModel):
    pass_probability: float  # percent
    predicted_result: str  # Pass / Fail
    risk_level: str  # Low / Medium / High
    reasons: list[str]
    suggestions: list[str]
    factors: list[Factor]
    features: dict[str, float]


class PredictionResponse(PredictionResult):
    id: int
    student_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PredictRequest(BaseModel):
    student_id: int = Field(gt=0)


class RefreshAllResponse(BaseModel):
    updated: int
    skipped_without_marks: int
