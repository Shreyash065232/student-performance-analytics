from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import models  # noqa: F401  (imports every model so create_all sees them)
from app.config import settings
from app.database import Base, SessionLocal, engine
from app.dependencies import get_current_user
from app.ml import predictor
from app.routers import analytics, auth, marks, prediction, students, subjects
from app.seed import ensure_admin, seed_if_empty
from app.utils.errors import ServiceError


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Runs once when the server starts
    Base.metadata.create_all(bind=engine)

    # Load (or train) the model first, so the first request is not slow
    try:
        predictor.load_model()
    except predictor.ModelNotReady as error:
        print(f"[warning] ML model is not ready: {error}")

    with SessionLocal() as db:
        ensure_admin(db)
        if settings.AUTO_SEED_DEMO and seed_if_empty(db):
            print("[info] Database was empty. Added demo students (synthetic data).")
    yield


app = FastAPI(
    title="Student Performance Analytics API",
    version="1.0.0",
    description="Student data, analytics and pass/fail prediction. "
    "Log in at POST /auth/login, then click Authorize and paste the token.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ServiceError)
async def service_error_handler(request: Request, error: ServiceError):
    return JSONResponse(status_code=error.status_code, content={"detail": error.detail})


# Login is open. Everything else needs a logged-in user.
app.include_router(auth.router)

protected = [Depends(get_current_user)]
app.include_router(students.router, dependencies=protected)
app.include_router(subjects.router, dependencies=protected)
app.include_router(marks.router, dependencies=protected)
app.include_router(prediction.router, dependencies=protected)
app.include_router(analytics.router, dependencies=protected)


@app.get("/")
def home():
    return {"message": "Student Performance Analytics API is running", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "ok"}
