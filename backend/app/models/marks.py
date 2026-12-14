from sqlalchemy import Column, Integer, Float, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship

from app.database import Base
from app.utils.scoring import weighted_percentage


class Mark(Base):
    __tablename__ = "marks"
    __table_args__ = (UniqueConstraint("student_id", "subject_id", name="uq_student_subject"),)

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(Integer, ForeignKey("students.id"), nullable=False, index=True)
    subject_id = Column(Integer, ForeignKey("subjects.id"), nullable=False, index=True)

    internal = Column(Float, nullable=False)
    assignment = Column(Float, nullable=False)
    practical = Column(Float, nullable=False)
    midterm = Column(Float, nullable=False)
    final_exam = Column(Float, nullable=True)

    student = relationship("Student", back_populates="marks")
    subject = relationship("Subject", back_populates="marks")

    @property
    def subject_name(self):
        return self.subject.name if self.subject else None

    @property
    def subject_code(self):
        return self.subject.code if self.subject else None

    @property
    def weighted_percentage(self):
        return round(
            weighted_percentage(
                self.internal, self.assignment, self.practical, self.midterm, self.final_exam
            ),
            1,
        )
