from pydantic import BaseModel, ConfigDict, Field


class MarkCreate(BaseModel):
    student_id: int = Field(gt=0)
    subject_id: int = Field(gt=0)

    internal: float = Field(ge=0, le=100)
    assignment: float = Field(ge=0, le=100)
    practical: float = Field(ge=0, le=100)
    midterm: float = Field(ge=0, le=100)
    # Leave empty if the final exam is not written yet
    final_exam: float | None = Field(default=None, ge=0, le=100)


class MarkResponse(MarkCreate):
    id: int
    subject_name: str | None = None
    subject_code: str | None = None
    weighted_percentage: float

    model_config = ConfigDict(from_attributes=True)
