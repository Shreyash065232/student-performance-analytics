# Import every model here so SQLAlchemy knows all tables before create_all().
from app.models.user import User  # noqa: F401
from app.models.student import Student  # noqa: F401
from app.models.subject import Subject  # noqa: F401
from app.models.marks import Mark  # noqa: F401
from app.models.prediction import Prediction  # noqa: F401
