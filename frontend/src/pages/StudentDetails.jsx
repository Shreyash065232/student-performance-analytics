import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Lightbulb, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import * as studentService from "../services/studentService";
import * as predictionService from "../services/predictionService";
import { errorMessage } from "../services/api";
import { useApi } from "../hooks/useApi";
import { useToast } from "../components/Toast.jsx";
import { formatDate, number, percent } from "../utils/format";
import Card from "../components/Card";
import RiskBadge from "../components/RiskBadge";
import DataTable from "../components/DataTable";
import Modal from "../components/Modal";
import ConfirmDialog from "../components/ConfirmDialog";
import StudentForm from "../components/StudentForm";
import MarkForm from "../components/MarkForm";
import PassGauge from "../charts/PassGauge";
import FactorBars from "../charts/FactorBars";
import { Async, EmptyState, ErrorBox } from "../components/StateView";

const PASS_MARK = 40;

function Fact({ label, value, warn }) {
  return (
    <div>
      <dt className="text-xs text-ink-soft">{label}</dt>
      <dd className={`font-display text-xl font-bold ${warn ? "text-high" : ""}`}>{value}</dd>
    </div>
  );
}

export default function StudentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const student = useApi(() => studentService.getStudent(id), [id]);
  const marks = useApi(() => studentService.getStudentMarks(id), [id]);
  const history = useApi(() => predictionService.getPredictionHistory(id), [id]);
  const subjects = useApi(() => studentService.listSubjects(), []);
  const options = useApi(() => studentService.getFilterOptions(), []);

  const [modal, setModal] = useState(null); // edit | delete | addMark | editMark | deleteMark
  const [serverError, setServerError] = useState("");
  const [predicting, setPredicting] = useState(false);

  const closeModal = () => {
    setModal(null);
    setServerError("");
  };
  const reloadAll = () => {
    student.reload();
    marks.reload();
    history.reload();
  };

  async function runPrediction() {
    setPredicting(true);
    try {
      await predictionService.predictStudent(Number(id));
      toast.success("Prediction updated.");
      reloadAll();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPredicting(false);
    }
  }

  async function saveStudent(data) {
    try {
      await studentService.updateStudent(id, data);
      toast.success("Changes saved.");
      closeModal();
      reloadAll();
    } catch (err) {
      setServerError(errorMessage(err));
    }
  }

  async function removeStudent() {
    try {
      await studentService.deleteStudent(id);
      toast.success("Student deleted.");
      navigate("/students", { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
      closeModal();
    }
  }

  async function saveMark(data) {
    try {
      if (modal.type === "editMark") await studentService.updateMark(modal.mark.id, { ...data, student_id: Number(id) });
      else await studentService.createMark({ ...data, student_id: Number(id) });
      toast.success("Marks saved. The prediction was updated.");
      closeModal();
      reloadAll();
    } catch (err) {
      setServerError(errorMessage(err));
    }
  }

  async function removeMark() {
    try {
      await studentService.deleteMark(modal.mark.id);
      toast.success("Marks deleted.");
      closeModal();
      reloadAll();
    } catch (err) {
      toast.error(errorMessage(err));
      closeModal();
    }
  }

  const markColumns = [
    {
      key: "subject",
      header: "Subject",
      render: (m) => (
        <div>
          <p className="font-semibold">{m.subject_name}</p>
          <p className="text-xs text-ink-soft">{m.subject_code}</p>
        </div>
      ),
    },
    { key: "internal", header: "Internal" },
    { key: "assignment", header: "Assignment" },
    { key: "practical", header: "Practical" },
    { key: "midterm", header: "Midterm" },
    { key: "final_exam", header: "Final", render: (m) => (m.final_exam === null ? <span className="text-ink-soft">Not yet</span> : m.final_exam) },
    {
      key: "pct",
      header: "Subject %",
      render: (m) => (
        <div>
          <p className="font-semibold">{number(m.weighted_percentage)}%</p>
          <p className="text-xs text-ink-soft">
            {m.final_exam === null ? "so far" : m.weighted_percentage >= PASS_MARK ? "Passed" : "Failed"}
          </p>
        </div>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      align: "right",
      render: (m) => (
        <div className="flex justify-end gap-1">
          <button className="btn btn-ghost" aria-label={`Edit marks for ${m.subject_name}`} onClick={() => setModal({ type: "editMark", mark: m })}>
            <Pencil className="h-4 w-4" />
          </button>
          <button className="btn btn-ghost hover:!text-high" aria-label={`Delete marks for ${m.subject_name}`} onClick={() => setModal({ type: "deleteMark", mark: m })}>
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <Async state={student}>
      {(s) => {
        const latest = history.data?.[0];
        // Show subjects of this student's department first
        const subjectChoices = (subjects.data ?? []).filter((sub) => sub.department === s.department);
        const takenIds = (marks.data ?? []).map((m) => m.subject_id);

        return (
          <>
            <Link to="/students" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">
              <ArrowLeft className="h-4 w-4" /> All students
            </Link>

            <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold sm:text-3xl">{s.name}</h1>
                <p className="mt-1 text-ink-soft">
                  {s.roll_number} · {s.department} · Semester {s.semester} · {s.email}
                </p>
                <div className="mt-2">
                  <RiskBadge level={s.risk_level} />
                </div>
              </div>
              <div className="flex gap-2">
                <button className="btn btn-outline" onClick={() => setModal({ type: "edit" })}>
                  <Pencil className="h-4 w-4" /> Edit
                </button>
                <button className="btn btn-outline hover:!text-high" onClick={() => setModal({ type: "delete" })}>
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
              <div className="space-y-6">
                <Card title="Snapshot">
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
                    <Fact label="Attendance" value={percent(s.attendance_percentage)} warn={s.attendance_percentage < 75} />
                    <Fact label="Study hours per week" value={number(s.study_hours_per_week)} warn={s.study_hours_per_week < 8} />
                    <Fact label="Backlogs" value={s.backlogs} warn={s.backlogs >= 2} />
                    <Fact label="Previous semester" value={percent(s.previous_semester_percentage)} />
                    <Fact label="Score so far" value={percent(s.overall_score)} />
                  </dl>
                </Card>

                <Card
                  title="Chance of passing"
                  help="This is the model's estimate. It uses attendance, study hours, internal, assignment, practical and midterm marks, previous result and backlogs. It does not use the final exam."
                  action={
                    <button className="btn btn-outline" onClick={runPrediction} disabled={predicting || !marks.data?.length}>
                      <RefreshCw className={`h-4 w-4 ${predicting ? "animate-spin" : ""}`} /> Predict again
                    </button>
                  }
                >
                  {history.error ? (
                    <ErrorBox message={history.error} onRetry={history.reload} />
                  ) : !latest ? (
                    <EmptyState
                      title="No prediction yet"
                      text="Add marks for at least one subject. The prediction appears on its own."
                      action={
                        <button className="btn btn-primary" onClick={() => setModal({ type: "addMark" })}>
                          <Plus className="h-4 w-4" /> Add marks
                        </button>
                      }
                    />
                  ) : (
                    <>
                      <PassGauge value={latest.pass_probability} />
                      <p className="mt-1 text-center text-sm text-ink-soft">
                        Predicted result: <strong className="text-ink">{latest.predicted_result}</strong>. Updated {formatDate(latest.created_at)}.
                      </p>
                    </>
                  )}
                </Card>
              </div>

              <div className="space-y-6">
                {latest && (
                  <>
                    <Card title="Why this result?" subtitle="Plain-English reasons found in the numbers.">
                      <ul className="list-disc space-y-1.5 pl-5">
                        {latest.reasons.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                      <div className="mt-4 rounded-xl bg-brand-tint p-4">
                        <p className="mb-2 flex items-center gap-2 font-semibold">
                          <Lightbulb className="h-4 w-4 text-brand" aria-hidden="true" /> What you can do
                        </p>
                        <ul className="list-disc space-y-1 pl-5 text-sm">
                          {latest.suggestions.map((t) => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                      </div>
                    </Card>

                    <Card
                      title="What pushed the chance up or down"
                      subtitle="Longer bar means a stronger effect."
                      help="Each bar compares one number with the class average. Green helps the student. Red hurts."
                    >
                      <FactorBars factors={latest.factors} />
                    </Card>
                  </>
                )}
              </div>
            </div>

            <Card
              title="Marks by subject"
              subtitle="All marks are out of 100. Add the final exam when it is written."
              className="mt-6 !p-0"
              action={
                <button className="btn btn-primary m-4 mb-0 sm:m-5 sm:mb-0" onClick={() => setModal({ type: "addMark" })}>
                  <Plus className="h-4 w-4" /> Add marks
                </button>
              }
            >
              <div className="px-0 pb-1 pt-2">
                <Async state={marks}>
                  {(rows) =>
                    rows.length === 0 ? (
                      <EmptyState title="No marks yet" text="Marks make the prediction possible." />
                    ) : (
                      <DataTable columns={markColumns} rows={rows} rowKey="id" />
                    )
                  }
                </Async>
              </div>
            </Card>

            {history.data?.length > 1 && (
              <Card title="Prediction history" subtitle="How the chance of passing changed over time." className="mt-6">
                <ul className="divide-y divide-line">
                  {history.data.slice(0, 6).map((h) => (
                    <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                      <span className="text-ink-soft">{formatDate(h.created_at)}</span>
                      <span className="flex items-center gap-3">
                        <strong>{percent(h.pass_probability, 0)}</strong>
                        <RiskBadge level={h.risk_level} />
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {modal?.type === "edit" && (
              <Modal title={`Edit ${s.name}`} onClose={closeModal} wide>
                <StudentForm student={s} departments={options.data?.departments} onSubmit={saveStudent} onCancel={closeModal} serverError={serverError} />
              </Modal>
            )}
            {modal?.type === "delete" && (
              <ConfirmDialog
                title="Delete this student?"
                message={`${s.name} and all their marks and predictions will be removed. This cannot be undone.`}
                onConfirm={removeStudent}
                onCancel={closeModal}
              />
            )}
            {(modal?.type === "addMark" || modal?.type === "editMark") && (
              <Modal title={modal.type === "addMark" ? "Add marks" : `Edit marks: ${modal.mark.subject_name}`} onClose={closeModal} wide>
                <MarkForm
                  mark={modal.mark}
                  subjects={subjectChoices.length ? subjectChoices : subjects.data ?? []}
                  takenSubjectIds={takenIds}
                  onSubmit={saveMark}
                  onCancel={closeModal}
                  serverError={serverError}
                />
                {!subjectChoices.length && (
                  <p className="mt-3 text-xs text-ink-soft">
                    No subjects exist for {s.department} yet. Add subjects in Settings.
                  </p>
                )}
              </Modal>
            )}
            {modal?.type === "deleteMark" && (
              <ConfirmDialog
                title="Delete these marks?"
                message={`The marks for ${modal.mark.subject_name} will be removed and the prediction will be updated.`}
                onConfirm={removeMark}
                onCancel={closeModal}
              />
            )}
          </>
        );
      }}
    </Async>
  );
}
