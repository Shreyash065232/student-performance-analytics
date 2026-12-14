from datetime import datetime, timezone

from sqlalchemy import JSON, Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from app.database import Base


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False, index=True)

    pass_probability = Column(Float, nullable=False)  
    predicted_result = Column(String(10), nullable=False) 
    risk_level = Column(String(10), nullable=False)  

    reasons = Column(JSON, nullable=False)  
    suggestions = Column(JSON, nullable=False)  
    factors = Column(JSON, nullable=False) 
    features = Column(JSON, nullable=False)  
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    student = relationship("Student", back_populates="predictions")
