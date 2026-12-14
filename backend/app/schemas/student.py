from pydantic import BaseModel, ConfigDict, EmailStr, Field


class StudentCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=100)
    roll_number: str = Field(min_length=1, max_length=50)
    email: EmailStr

    department: str = Field(min_length=1, max_length=100)

    semester: int = Field(ge=1, le=8)

    attendance_percentage: float = Field(ge=0, le=100)

    study_hours_per_week: float = Field(ge=0, le=100)

    backlogs: int = Field(ge=0, le=50)

    previous_semester_percentage: float | None = Field(default=None, ge=0, le=100)


class StudentResponse(StudentCreate):
    id: int

    model_config = ConfigDict(from_attributes=True, str_strip_whitespace=True)


class StudentOut(StudentResponse):
    """Student + the latest score and risk (used by the list and detail pages)."""

    overall_score: float | None = None  # average subject percentage
    risk_level: str | None = None  # Low / Medium / High, None if never predicted
    pass_probability: float | None = None  # percent


class StudentPage(BaseModel):
    items: list[StudentOut]
    total: int
    page: int
    page_size: int
    pages: int


class FilterOptions(BaseModel):
    departments: list[str]
    semesters: list[int]
