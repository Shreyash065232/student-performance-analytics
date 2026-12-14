import { useMemo, useState } from "react";
import Field from "./Field";
import { number } from "../utils/format";

// Same weights as the backend (backend/app/utils/scoring.py)
const PARTS = [
  { key: "internal", label: "Internal", weight: 15 },
  { key: "assignment", label: "Assignment", weight: 10 },
  { key: "practical", label: "Practical", weight: 15 },
  { key: "midterm", label: "Midterm", weight: 20 },
  { key: "final_exam", label: "Final exam", weight: 40, optional: true },
];

function livePercentage(values) {
  const nums = {};
  for (const p of PARTS) {
    if (values[p.key] === "" || Number.isNaN(Number(values[p.key]))) {
      if (!p.optional) return null;
      nums[p.key] = null;
    } else nums[p.key] = Number(values[p.key]);
  }
  const partial = PARTS.filter((p) => !p.optional).reduce((sum, p) => sum + (nums[p.key] * p.weight) / 100, 0);
  return nums.final_exam === null ? partial / 0.6 : partial + (nums.final_exam * 40) / 100;
}

export default function MarkForm({ mark, subjects, takenSubjectIds = [], onSubmit, onCancel, serverError }) {
  const editing = Boolean(mark);
  const available = subjects.filter((s) => editing || !takenSubjectIds.includes(s.id));

  const [subjectId, setSubjectId] = useState(mark ? String(mark.subject_id) : "");
  const [values, setValues] = useState({
    internal: mark?.internal ?? "",
    assignment: mark?.assignment ?? "",
    practical: mark?.practical ?? "",
    midterm: mark?.midterm ?? "",
    final_exam: mark?.final_exam ?? "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const preview = useMemo(() => livePercentage(values), [values]);
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    const e = {};
    if (!subjectId) e.subject = "Choose a subject.";
    for (const p of PARTS) {
      const v = values[p.key];
      if (v === "" || v === null) {
        if (!p.optional) e[p.key] = "Enter marks from 0 to 100.";
      } else if (Number.isNaN(Number(v)) || Number(v) < 0 || Number(v) > 100) {
        e[p.key] = "Enter marks from 0 to 100.";
      }
    }
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      await onSubmit({
        subject_id: Number(subjectId),
        internal: Number(values.internal),
        assignment: Number(values.assignment),
        practical: Number(values.practical),
        midterm: Number(values.midterm),
        final_exam: values.final_exam === "" ? null : Number(values.final_exam),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {serverError && (
        <p className="mb-4 rounded-lg bg-high-tint p-3 text-sm font-medium text-high" role="alert">
          {serverError}
        </p>
      )}
      <Field label="Subject" name="subject" error={errors.subject} hint={!available.length ? "All subjects already have marks for this student." : undefined}>
        <select id="subject" className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} disabled={editing}>
          <option value="">Choose a subject</option>
          {available.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.code})
            </option>
          ))}
        </select>
      </Field>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {PARTS.map((p) => (
          <Field
            key={p.key}
            label={`${p.label} (counts ${p.weight}%)`}
            name={p.key}
            error={errors[p.key]}
            hint={p.optional ? "Leave empty until the exam is written." : undefined}
          >
            <input id={p.key} inputMode="decimal" className="input" value={values[p.key]} onChange={set(p.key)} aria-invalid={errors[p.key] ? "true" : undefined} placeholder="0 to 100" />
          </Field>
        ))}
      </div>

      <p className="mt-4 rounded-lg bg-paper p-3 text-sm">
        {preview === null ? (
          "Fill in the marks to see the subject percentage."
        ) : (
          <>
            Subject percentage: <strong>{number(preview)}%</strong>
            {values.final_exam === "" && <span className="text-ink-soft"> (score so far, final exam not added)</span>}
          </>
        )}
      </p>

      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn btn-outline" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Saving..." : editing ? "Save marks" : "Add marks"}
        </button>
      </div>
    </form>
  );
}
