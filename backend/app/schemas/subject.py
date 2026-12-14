from pydantic import BaseModel, ConfigDict, Field


class SubjectCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=100)
    code: str = Field(min_length=1, max_length=30)
    semester: int = Field(ge=1, le=8)
    department: str = Field(min_length=1, max_length=100)


class SubjectResponse(SubjectCreate):
    id: int

    model_config = ConfigDict(from_attributes=True, str_strip_whitespace=True)
