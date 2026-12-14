"""Demo data and the first admin user.

Run by hand:
    python -m app.seed            add demo students if the database is empty
    python -m app.seed --reset    DELETE everything, then add fresh demo data

All names and numbers are synthetic (made up by a random generator).
"""

import sys

import numpy as np
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import Base, SessionLocal, engine
from app import models  # noqa: F401  (registers all tables)
from app.models.marks import Mark
from app.models.student import Student
from app.models.subject import Subject
from app.models.user import User
from app.services import prediction_service
from app.utils.scoring import WEIGHTS
from app.utils.security import hash_password

DEPARTMENTS = {
    "Computer Applications": ("CA", [
        ["Programming in C", "Digital Electronics", "Business Communication"],
        ["Data Structures", "Database Management Systems", "Mathematics for Computing"],
        ["Object Oriented Programming", "Operating Systems", "Web Technologies"],
        ["Python Programming", "Computer Networks", "Software Engineering"],
        ["Data Analytics", "Cloud Computing", "Mobile App Development"],
        ["Machine Learning Basics", "Software Testing", "Cyber Security"],
    ]),
    "Management": ("MG", [
        ["Principles of Management", "Business Economics", "Financial Accounting"],
        ["Marketing Management", "Business Statistics", "Organizational Behaviour"],
        ["Human Resource Management", "Cost Accounting", "Business Law"],
        ["Operations Management", "Financial Management", "Research Methods"],
        ["Entrepreneurship", "Business Analytics", "Strategic Management"],
        ["International Business", "Project Management", "Consumer Behaviour"],
    ]),
    "Commerce": ("CM", [
        ["Financial Accounting", "Business Organisation", "Business Mathematics"],
        ["Corporate Accounting", "Business Law", "Micro Economics"],
        ["Income Tax", "Banking and Insurance", "Company Law"],
        ["Auditing", "Cost Accounting", "Macro Economics"],
        ["GST and Indirect Tax", "Financial Markets", "Management Accounting"],
        ["Investment Analysis", "E-Commerce", "Financial Reporting"],
    ]),
}

FIRST_NAMES = [
    "Aarav", "Vivaan", "Aditya", "Arjun", "Sai", "Ishaan", "Rohan", "Kabir", "Yash", "Om",
    "Ananya", "Diya", "Isha", "Kavya", "Meera", "Neha", "Priya", "Riya", "Sneha", "Tanvi",
    "Shreya", "Pooja", "Nikhil", "Rahul", "Siddharth", "Aditi", "Pranav", "Mihir", "Sakshi", "Varun",
]
LAST_NAMES = [
    "Patil", "Deshmukh", "Kulkarni", "Jadhav", "Pawar", "Shinde", "More", "Joshi", "Gaikwad", "Kale",
    "Bhosale", "Naik", "Chavan", "Sawant", "Mane", "Thakur", "Iyer", "Sharma", "Verma", "Gupta",
]


def ensure_admin(db: Session) -> None:
    """Create the first login if there are no users yet."""
    if db.scalar(select(func.count()).select_from(User)) == 0:
        db.add(
            User(
                username=settings.ADMIN_USERNAME,
                full_name=settings.ADMIN_FULL_NAME,
                password_hash=hash_password(settings.ADMIN_PASSWORD),
                role="admin",
            )
        )
        db.commit()


def _clip(value, low=0.0, high=100.0):
    return float(min(max(value, low), high))


def seed_demo(db: Session, students_count: int = 60, seed: int = 42) -> None:
    rng = np.random.default_rng(seed)

    # 1. Subjects
    subjects = []
    for department, (prefix, semesters) in DEPARTMENTS.items():
        for sem_index, names in enumerate(semesters, start=1):
            for position, name in enumerate(names, start=1):
                subjects.append(
                    Subject(
                        name=name,
                        code=f"{prefix}{sem_index}{position:02d}",
                        semester=sem_index,
                        department=department,
                    )
                )
    db.add_all(subjects)
    db.commit()
    subjects_by_group = {}
    for subject in subjects:
        subjects_by_group.setdefault((subject.department, subject.semester), []).append(subject)

    # 2. Students and their marks
    names_used = set()
    dept_list = list(DEPARTMENTS)
    for number in range(1, students_count + 1):
        while True:
            first = FIRST_NAMES[rng.integers(len(FIRST_NAMES))]
            last = LAST_NAMES[rng.integers(len(LAST_NAMES))]
            if (first, last) not in names_used:
                names_used.add((first, last))
                break

        department = dept_list[(number - 1) % len(dept_list)]
        prefix = DEPARTMENTS[department][0]
        semester = int(rng.integers(1, 7))

        ability = rng.normal(0, 1)
        attendance = _clip(72 + 9 * ability + rng.normal(0, 10), 25, 100)
        study_hours = _clip(11 + 3.5 * ability + rng.normal(0, 4), 0, 40)
        backlogs = int(min(rng.poisson(float(np.clip(0.9 - 0.8 * ability, 0.02, 4))), 8))
        previous = _clip(58 + 13 * ability + rng.normal(0, 8))

        student = Student(
            name=f"{first} {last}",
            roll_number=f"{prefix}24{number:03d}",
            email=f"{first.lower()}.{last.lower()}{number}@mail.example.com",
            department=department,
            semester=semester,
            attendance_percentage=round(attendance, 1),
            study_hours_per_week=round(study_hours, 1),
            backlogs=backlogs,
            previous_semester_percentage=round(previous, 1),
        )
        db.add(student)
        db.flush()  # gives student.id

        # About 3 in 4 students already have final exam results
        has_final = rng.random() < 0.75
        for subject in subjects_by_group[(department, semester)]:
            final = _clip(
                50 + 15 * ability + 0.20 * (attendance - 72) + 0.60 * (study_hours - 11)
                - 2.0 * backlogs + rng.normal(0, 9)
            )
            db.add(
                Mark(
                    student_id=student.id,
                    subject_id=subject.id,
                    internal=round(_clip(56 + 14 * ability + rng.normal(0, 8)), 1),
                    assignment=round(_clip(62 + 12 * ability + rng.normal(0, 10)), 1),
                    practical=round(_clip(65 + 11 * ability + rng.normal(0, 9)), 1),
                    midterm=round(_clip(54 + 16 * ability + rng.normal(0, 10)), 1),
                    final_exam=round(final, 1) if has_final else None,
                )
            )
    db.commit()

    # 3. First predictions for everyone
    prediction_service.refresh_all(db)


def seed_if_empty(db: Session) -> bool:
    if db.scalar(select(func.count()).select_from(Student)) == 0:
        seed_demo(db)
        return True
    return False


def main():
    reset = "--reset" in sys.argv
    if reset:
        print("Deleting all tables...")
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        ensure_admin(db)
        if reset or db.scalar(select(func.count()).select_from(Student)) == 0:
            print("Adding demo data (this trains the model on first use, please wait)...")
            seed_demo(db)
            print("Done. 60 demo students added.")
        else:
            print("Database already has students. Use --reset to start fresh.")
    print(f"Login: {settings.ADMIN_USERNAME} / {settings.ADMIN_PASSWORD}")


if __name__ == "__main__":
    main()
