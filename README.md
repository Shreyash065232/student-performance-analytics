# Student Performance Analytics & Prediction System

A web app for teachers. Add students and marks, see charts, and get a pass/fail
prediction with plain-English reasons for every student.

**Stack:** React + Vite + Tailwind + Recharts (frontend) · FastAPI + SQLAlchemy + MySQL (backend) · scikit-learn (ML)

## Run it (3 steps)

You need Python 3.11+, Node.js LTS and MySQL (or use SQLite, see step 1).

### 1. Database
Create an empty MySQL database:
```sql
CREATE DATABASE student_analytics;
```
Check `backend/.env` (`DATABASE_URL`). **Old tables from earlier phases must be removed**
(the marks table changed): run `DROP DATABASE student_analytics; CREATE DATABASE student_analytics;`.
No MySQL? Set `DATABASE_URL=sqlite:///./student_analytics.db` in `backend/.env`.

### 2. Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows   (Mac/Linux: source venv/bin/activate)
pip install -r requirements.txt
uvicorn app.main:app --reload
```
On the first start it creates the tables, trains the ML model (a few seconds),
adds 60 synthetic demo students and an admin user. API docs: http://localhost:8000/docs

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 and log in with **admin / admin123** (change it in Settings).

## Useful commands
| Command (run in `backend/`) | What it does |
|---|---|
| `python -m app.seed --reset` | Delete everything and add fresh demo data |
| `python ../ml/train.py` | Train the model again (run from `ml/` or the project root) |
| `python -m pytest tests -v` | Run the 14 API tests (they use a temporary SQLite file) |

Set `AUTO_SEED_DEMO=false` in `.env` if you do not want demo students on an empty database.

## Project map
```
backend/app/
  main.py          app, CORS, routers, startup (tables, model, admin, demo data)
  models/          database tables (users, students, subjects, marks, predictions)
  schemas/         what data may come in and go out (Pydantic)
  routers/         URLs, kept thin
  services/        the real logic (queries, analytics, prediction)
  ml/predictor.py  loads the saved model and explains a prediction
  utils/           scoring rules, passwords + login tokens
  seed.py          demo data
ml/train.py        makes synthetic data, trains + compares two models, saves the best
frontend/src/
  pages/           Login, Dashboard, Students, StudentDetails, Analytics, Predictions, Settings, Help
  components/      reusable pieces (tables, forms, modals, badges)
  charts/          Recharts charts and the pass-chance gauge
  services/        Axios + one file per API area
  hooks/           useApi, useAuth, useDebounce
```

## How the prediction works
1. Eight inputs per student: attendance, study hours, internal, assignment, practical, midterm
   (averaged over subjects), previous semester %, backlogs.
2. The **final exam is never an input** (that would be data leakage). It only decides who passed.
3. Logistic Regression is compared with Random Forest. The simpler one is kept unless the forest is clearly better.
4. Risk: pass chance below 40% = High, 40-70% = Medium, above 70% = Low.
5. Predictions update by themselves when marks or student details change.

Subject % = internal 15% + assignment 10% + practical 15% + midterm 20% + final 40%. Pass mark = 40
(`backend/app/utils/scoring.py` and `ml/train.py`).

## Data honesty
All demo students and the training data are **synthetic** (made by a random generator).
The model shows how the system works. Train it on real data before using it for real decisions.
To use real data, replace `make_dataset()` in `ml/train.py` with your CSV and run it again.

## Teamwork notes
- Never commit `.env` (use `.env.example`). The trained `model.joblib` is not committed; it is created on first run.
- Frontend talks only to the API (`VITE_API_URL`, default `http://localhost:8000`).
