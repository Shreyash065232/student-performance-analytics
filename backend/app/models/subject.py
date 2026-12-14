from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship

from app.database import Base


class Subject(Base):
    __tablename__ = "subjects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    code = Column(String(30), unique=True, nullable=False)
    semester = Column(Integer, nullable=False)
    department = Column(String(100), nullable=False)

    marks = relationship("Mark", back_populates="subject")
