import pytest

STUDENT = {
    "name": "Test Student",
    "roll_number": "T001",
    "email": "test.student@mail.example.com",
    "department": "Computer Applications",
    "semester": 3,
    "attendance_percentage": 82,
    "study_hours_per_week": 10,
    "backlogs": 0,
    "previous_semester_percentage": 70,
}


# ---------- Auth ----------

def test_login_wrong_password(client):
    r = client.post("/auth/login", json={"username": "admin", "password": "nope"})
    assert r.status_code == 401


def test_routes_need_login(client):
    assert client.get("/students/").status_code == 401
    assert client.get("/analytics/overview").status_code == 401


def test_me(client, auth_headers):
    r = client.get("/auth/me", headers=auth_headers)
    assert r.status_code == 200
    assert r.json()["username"] == "admin"


# ---------- Students ----------

def test_student_crud_flow(client, auth_headers):
    r = client.post("/students/", json=STUDENT, headers=auth_headers)
    assert r.status_code == 201
    student_id = r.json()["id"]
    assert r.json()["risk_level"] is None  # no marks yet

    # duplicate roll number
    dup = client.post("/students/", json={**STUDENT, "email": "other@mail.example.com"}, headers=auth_headers)
    assert dup.status_code == 409

    # update
    upd = client.put(
        f"/students/{student_id}", json={**STUDENT, "semester": 4}, headers=auth_headers
    )
    assert upd.status_code == 200
    assert upd.json()["semester"] == 4

    # read
    assert client.get(f"/students/{student_id}", headers=auth_headers).json()["name"] == "Test Student"
    assert client.get("/students/99999", headers=auth_headers).status_code == 404

    # delete
    assert client.delete(f"/students/{student_id}", headers=auth_headers).status_code == 200
    assert client.get(f"/students/{student_id}", headers=auth_headers).status_code == 404


def test_student_validation(client, auth_headers):
    bad = {**STUDENT, "roll_number": "BAD1", "email": "bad1@mail.example.com", "attendance_percentage": 150}
    assert client.post("/students/", json=bad, headers=auth_headers).status_code == 422
    bad = {**STUDENT, "roll_number": "BAD2", "email": "not-an-email"}
    assert client.post("/students/", json=bad, headers=auth_headers).status_code == 422


# ---------- Subjects, marks, prediction ----------

@pytest.fixture(scope="module")
def setup(client, auth_headers):
    student = client.post(
        "/students/",
        json={**STUDENT, "roll_number": "P001", "email": "p001@mail.example.com"},
        headers=auth_headers,
    ).json()
    subject = client.post(
        "/subjects/",
        json={"name": "Python", "code": "PY101", "semester": 3, "department": "Computer Applications"},
        headers=auth_headers,
    ).json()
    return student, subject


def test_duplicate_subject_code(client, auth_headers, setup):
    r = client.post(
        "/subjects/",
        json={"name": "Other", "code": "PY101", "semester": 1, "department": "X"},
        headers=auth_headers,
    )
    assert r.status_code == 409


def test_predict_without_marks_gives_clear_error(client, auth_headers, setup):
    student, _ = setup
    r = client.post("/predict/", json={"student_id": student["id"]}, headers=auth_headers)
    assert r.status_code == 422
    assert "no marks" in r.json()["detail"].lower()


def test_marks_and_prediction_flow(client, auth_headers, setup):
    student, subject = setup
    marks = {
        "student_id": student["id"], "subject_id": subject["id"],
        "internal": 80, "assignment": 85, "practical": 80, "midterm": 78, "final_exam": None,
    }
    r = client.post("/marks/", json=marks, headers=auth_headers)
    assert r.status_code == 201
    body = r.json()
    assert body["subject_name"] == "Python"
    assert body["weighted_percentage"] == pytest.approx(80.2, abs=0.1)
    mark_id = body["id"]

    # second row for same student + subject is rejected
    assert client.post("/marks/", json=marks, headers=auth_headers).status_code == 409
    # unknown student
    assert client.post("/marks/", json={**marks, "student_id": 99999}, headers=auth_headers).status_code == 404

    # marks creation made a prediction automatically
    detail = client.get(f"/students/{student['id']}", headers=auth_headers).json()
    assert detail["risk_level"] == "Low"
    assert detail["pass_probability"] > 70

    pred = client.post("/predict/", json={"student_id": student["id"]}, headers=auth_headers).json()
    assert pred["predicted_result"] == "Pass"
    assert pred["reasons"] and pred["suggestions"] and pred["factors"]

    # worse marks -> higher risk, history grows
    worse = {**marks, "internal": 20, "assignment": 25, "practical": 30, "midterm": 15}
    assert client.put(f"/marks/{mark_id}", json=worse, headers=auth_headers).status_code == 200
    detail = client.get(f"/students/{student['id']}", headers=auth_headers).json()
    assert detail["risk_level"] == "High"
    history = client.get(f"/predict/student/{student['id']}/history", headers=auth_headers).json()
    assert len(history) == 2
    assert history[0]["pass_probability"] < history[1]["pass_probability"]

    # cannot delete a subject that has marks
    assert client.delete(f"/subjects/{subject['id']}", headers=auth_headers).status_code == 409


def test_what_if(client, auth_headers):
    good = {
        "attendance": 95, "study_hours": 20, "internal": 85, "assignment": 85,
        "practical": 85, "midterm": 85, "previous_semester_percentage": 85, "backlogs": 0,
    }
    weak = {
        "attendance": 40, "study_hours": 2, "internal": 25, "assignment": 30,
        "practical": 35, "midterm": 20, "previous_semester_percentage": 35, "backlogs": 4,
    }
    p_good = client.post("/predict/what-if", json=good, headers=auth_headers).json()
    p_weak = client.post("/predict/what-if", json=weak, headers=auth_headers).json()
    assert p_good["pass_probability"] > 90
    assert p_weak["pass_probability"] < 20
    assert p_weak["risk_level"] == "High"
    assert client.post("/predict/what-if", json={**good, "attendance": 500}, headers=auth_headers).status_code == 422


def test_model_info(client, auth_headers):
    info = client.get("/predict/model-info", headers=auth_headers).json()
    assert info["metrics"]["accuracy"] > 0.8
    assert len(info["features"]) == 8


# ---------- List, filter, analytics ----------

@pytest.fixture(scope="module")
def demo_data(client, auth_headers):
    from app.database import SessionLocal
    from app.seed import seed_demo

    with SessionLocal() as db:
        seed_demo(db, students_count=30, seed=7)


def test_list_search_filter_sort_pages(client, auth_headers, demo_data):
    page = client.get("/students/?page_size=5&sort_by=risk", headers=auth_headers).json()
    assert len(page["items"]) == 5
    assert page["total"] >= 30
    probs = [s["pass_probability"] for s in page["items"] if s["pass_probability"] is not None]
    assert probs == sorted(probs)  # riskiest first

    ca = client.get("/students/?department=Computer Applications&page_size=100", headers=auth_headers).json()
    assert all(s["department"] == "Computer Applications" for s in ca["items"])

    high = client.get("/students/?risk=High&page_size=100", headers=auth_headers).json()
    assert all(s["risk_level"] == "High" for s in high["items"])

    found = client.get("/students/?search=P001", headers=auth_headers).json()
    assert found["total"] == 1

    opts = client.get("/students/filters/options", headers=auth_headers).json()
    assert "Computer Applications" in opts["departments"]


def test_analytics(client, auth_headers, demo_data):
    ov = client.get("/analytics/overview", headers=auth_headers).json()
    assert ov["total_students"] >= 30
    assert 0 <= ov["average_attendance"] <= 100
    assert ov["high_risk"] + ov["medium_risk"] + ov["low_risk"] + ov["not_predicted"] == ov["total_students"]

    perf = client.get("/analytics/performance", headers=auth_headers).json()
    assert sum(b["students"] for b in perf["distribution"]) > 0
    assert perf["by_department"] and perf["by_subject"] and perf["by_semester"]

    att = client.get("/analytics/attendance", headers=auth_headers).json()
    assert att["points"] and len(att["bands"]) == 4

    risk = client.get("/analytics/risk", headers=auth_headers).json()
    assert set(risk["counts"]) == {"High", "Medium", "Low"}
    assert len(risk["at_risk"]) <= 10


def test_refresh_all(client, auth_headers, demo_data):
    r = client.post("/predict/refresh-all", headers=auth_headers).json()
    assert r["updated"] > 0


def test_change_password(client, auth_headers):
    bad = client.post("/auth/change-password", json={"current_password": "x", "new_password": "newpass1"}, headers=auth_headers)
    assert bad.status_code == 400
