from sqlalchemy import Column, Integer, String, Float
from sqlalchemy.orm import relationship

from app.database import Base


class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    roll_number = Column(String(50), unique=True, nullable=False)
    email = Column(String(100), unique=True, nullable=False)
    department = Column(String(100), nullable=False)
    semester = Column(Integer, nullable=False)
    attendance_percentage = Column(Float, nullable=False)
    study_hours_per_week = Column(Float, nullable=False)
    backlogs = Column(Integer, default=0)
    previous_semester_percentage = Column(Float, nullable=True)

    marks = relationship("Mark", back_populates="student", cascade="all, delete-orphan")
    predictions = relationship(
        "Prediction", back_populates="student", cascade="all, delete-orphan"
    )
