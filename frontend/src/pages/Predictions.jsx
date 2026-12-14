import { useEffect, useState } from "react";
import { Lightbulb, RefreshCw } from "lucide-react";
import * as predictionService from "../services/predictionService";
import * as studentService from "../services/studentService";
import { errorMessage } from "../services/api";
import { useApi } from "../hooks/useApi";
import { useDebounce } from "../hooks/useDebounce";
import { useToast } from "../components/Toast.jsx";
import { formatDate } from "../utils/format";
import PageHeader from "../components/PageHeader";
import Card from "../components/Card";
import RiskBadge from "../components/RiskBadge";
import PassGauge from "../charts/PassGauge";
import FactorBars from "../charts/FactorBars";
import { Async, ErrorBox } from "../components/StateView";

const FIELDS = [
  { key: "attendance", label: "Attendance", unit: "%", min: 0, max: 100, step: 1, help: "Share of classes attended." },
  { key: "study_hours", label: "Study hours per week", unit: " h", min: 0, max: 40, step: 1, help: "Self-study outside class." },
  { key: "internal", label: "Internal marks", unit: "", min: 0, max: 100, step: 1, help: "Average over all subjects." },
  { key: "assignment", label: "Assignment marks", unit: "", min: 0, max: 100, step: 1, help: "Average over all subjects." },
  { key: "practical", label: "Practical marks", unit: "", min: 0, max: 100, step: 1, help: "Average over all subjects." },
  { key: "midterm", label: "Midterm marks", unit: "", min: 0, max: 100, step: 1, help: "Average over all subjects." },
  { key: "previous_semester_percentage", label: "Previous semester result", unit: "%", min: 0, max: 100, step: 1, help: "Last semester's percentage." },
  { key: "backlogs", label: "Backlogs", unit: "", min: 0, max: 10, step: 1, help: "Subjects not yet cleared." },
];

const START = {
  attendance: 75, study_hours: 10, internal: 60, assignment: 65,
  practical: 65, midterm: 55, previous_semester_percentage: 60, backlogs: 0,
};

function Simulator() {
  const toast = useToast();
  const [values, setValues] = useState(START);
  const debounced = useDebounce(values, 250);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const students = useApi(() => studentService.listStudents({ page_size: 100, sort_by: "name" }), []);

  // Re-calculate a moment after the sliders stop moving
  useEffect(() => {
    let cancelled = false;
    predictionService
      .predictWhatIf(debounced)
      .then((r) => !cancelled && (setResult(r), setError("")))
      .catch((e) => !cancelled && setError(errorMessage(e)));
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  async function loadStudent(id) {
    if (!id) return;
    try {
      const history = await predictionService.getPredictionHistory(id);
      if (!history.length) {
        toast.error("This student has no prediction yet. Add marks first.");
        return;
      }
      const f = history[0].features;
      setValues(Object.fromEntries(FIELDS.map((x) => [x.key, Math.round(f[x.key])])));
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <Card
        title="Try different numbers"
        subtitle="Move the sliders. The result updates by itself. Nothing is saved."
        action={
          <button className="btn btn-outline" onClick={() => setValues(START)}>
            Reset
          </button>
        }
      >
        <div className="mb-5">
          <label htmlFor="start-from" className="field-label">Start from a real student</label>
          <select id="start-from" className="input" defaultValue="" onChange={(e) => loadStudent(e.target.value)}>
            <option value="">Choose a student (optional)</option>
            {students.data?.items.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.roll_number})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-4">
          {FIELDS.map((f) => (
            <div key={f.key}>
              <div className="flex items-baseline justify-between">
                <label htmlFor={f.key} className="text-sm font-semibold">{f.label}</label>
                <span className="font-display text-lg font-bold">
                  {values[f.key]}
                  {f.unit}
                </span>
              </div>
              <input
                id={f.key}
                type="range"
                min={f.min}
                max={f.max}
                step={f.step}
                value={values[f.key]}
                onChange={(e) => setValues((v) => ({ ...v, [f.key]: Number(e.target.value) }))}
                className="w-full accent-brand"
                aria-describedby={`${f.key}-help`}
              />
              <p id={`${f.key}-help`} className="field-hint !mt-0">{f.help}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="space-y-6">
        {error ? (
          <ErrorBox message={error} />
        ) : result ? (
          <>
            <Card title="Result">
              <PassGauge value={result.pass_probability} />
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm">
                <RiskBadge level={result.risk_level} />
                <span className="text-ink-soft">Predicted result: <strong className="text-ink">{result.predicted_result}</strong></span>
              </div>
            </Card>
            <Card title="Why?">
              <ul className="list-disc space-y-1.5 pl-5">
                {result.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <div className="mt-4 rounded-xl bg-brand-tint p-4">
                <p className="mb-2 flex items-center gap-2 font-semibold">
                  <Lightbulb className="h-4 w-4 text-brand" aria-hidden="true" /> What would help
                </p>
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {result.suggestions.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </Card>
            <Card title="Biggest effects" subtitle="Green helps, red hurts.">
              <FactorBars factors={result.factors} />
            </Card>
          </>
        ) : null}
      </div>
    </div>
  );
}

function ModelReport() {
  const toast = useToast();
  const info = useApi(() => predictionService.getModelInfo(), []);
  const [busy, setBusy] = useState(false);

  async function refreshAll() {
    setBusy(true);
    try {
      const r = await predictionService.refreshAllPredictions();
      toast.success(`Predictions checked for ${r.updated} students. ${r.skipped_without_marks} skipped (no marks).`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card
      title="How good is the model?"
      subtitle="Tested on students it had never seen."
      action={
        <button className="btn btn-outline" onClick={refreshAll} disabled={busy}>
          <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} /> Re-check all students
        </button>
      }
    >
      <Async state={info}>
        {(m) => {
          const cm = m.metrics.confusion_matrix;
          return (
            <div className="space-y-5">
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-ink-soft">Model</dt>
                  <dd className="font-display text-lg font-bold">{m.model_name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-soft">Correct overall</dt>
                  <dd className="font-display text-lg font-bold">{Math.round(m.metrics.accuracy * 100)}%</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-soft">Failing students found</dt>
                  <dd className="font-display text-lg font-bold">{Math.round(m.metrics.fail_recall * 100)}%</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-soft">Ranking quality (ROC AUC)</dt>
                  <dd className="font-display text-lg font-bold">{m.metrics.roc_auc}</dd>
                </div>
              </dl>

              <p className="text-sm">
                Out of the test students who really failed, the model found <strong>{cm.true_fail_found}</strong> and
                missed <strong>{cm.fail_missed}</strong>. It also warned about <strong>{cm.pass_wrongly_flagged_fail}</strong>{" "}
                students who actually passed.
              </p>

              <p className="rounded-lg bg-medium-tint p-3 text-sm text-medium">
                {m.data_note} It learned from {m.rows_used.toLocaleString()} made-up students, so use it to learn and
                demo. Train it on real college data before using it for real decisions. Trained {formatDate(m.trained_at)}.
              </p>
            </div>
          );
        }}
      </Async>
    </Card>
  );
}

export default function Predictions() {
  return (
    <>
      <PageHeader
        title="Predictions"
        subtitle="Test what-if cases to see how attendance, study time and marks change the chance of passing."
      />
      <div className="space-y-6">
        <Simulator />
        <ModelReport />
      </div>
    </>
  );
}
