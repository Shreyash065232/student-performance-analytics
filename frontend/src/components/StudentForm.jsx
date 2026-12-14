import { useState } from "react";
import Field from "./Field";

const EMPTY = {
  name: "",
  roll_number: "",
  email: "",
  department: "",
  semester: "1",
  attendance_percentage: "",
  study_hours_per_week: "",
  backlogs: "0",
  previous_semester_percentage: "",
};

function toForm(student) {
  if (!student) return EMPTY;
  return {
    name: student.name,
    roll_number: student.roll_number,
    email: student.email,
    department: student.department,
    semester: String(student.semester),
    attendance_percentage: String(student.attendance_percentage),
    study_hours_per_week: String(student.study_hours_per_week),
    backlogs: String(student.backlogs ?? 0),
    previous_semester_percentage:
      student.previous_semester_percentage === null ? "" : String(student.previous_semester_percentage),
  };
}

function checkRange(value, min, max, label, errors, key, { required = true, whole = false } = {}) {
  if (value === "") {
    if (required) errors[key] = `Enter ${label}.`;
    return;
  }
  const n = Number(value);
  if (Number.isNaN(n)) errors[key] = "Enter a number.";
  else if (whole && !Number.isInteger(n)) errors[key] = "Enter a whole number.";
  else if (n < min || n > max) errors[key] = `Enter a value from ${min} to ${max}.`;
}

export default function StudentForm({ student, departments = [], onSubmit, onCancel, serverError }) {
  const [form, setForm] = useState(() => toForm(student));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = "Enter the student's name.";
    if (!form.roll_number.trim()) e.roll_number = "Enter a roll number.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = "Enter a valid email, like name@college.edu.";
    if (!form.department.trim()) e.department = "Enter a department.";
    checkRange(form.attendance_percentage, 0, 100, "attendance", e, "attendance_percentage");
    checkRange(form.study_hours_per_week, 0, 100, "study hours", e, "study_hours_per_week");
    checkRange(form.backlogs, 0, 50, "backlogs", e, "backlogs", { whole: true });
    checkRange(form.previous_semester_percentage, 0, 100, "a percentage", e, "previous_semester_percentage", {
      required: false,
    });
    return e;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        roll_number: form.roll_number.trim(),
        email: form.email.trim(),
        department: form.department.trim(),
        semester: Number(form.semester),
        attendance_percentage: Number(form.attendance_percentage),
        study_hours_per_week: Number(form.study_hours_per_week),
        backlogs: Number(form.backlogs),
        previous_semester_percentage:
          form.previous_semester_percentage === "" ? null : Number(form.previous_semester_percentage),
      });
    } finally {
      setSaving(false);
    }
  }

  const inv = (key) => (errors[key] ? { "aria-invalid": "true", "aria-describedby": `${key}-error` } : {});

  return (
    <form onSubmit={handleSubmit} noValidate>
      {serverError && (
        <p className="mb-4 rounded-lg bg-high-tint p-3 text-sm font-medium text-high" role="alert">
          {serverError}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" name="name" error={errors.name} className="sm:col-span-2">
          <input id="name" className="input" value={form.name} onChange={set("name")} {...inv("name")} />
        </Field>
        <Field label="Roll number" name="roll_number" error={errors.roll_number} hint="Must be unique.">
          <input id="roll_number" className="input" value={form.roll_number} onChange={set("roll_number")} {...inv("roll_number")} />
        </Field>
        <Field label="Email" name="email" error={errors.email} hint="Must be unique.">
          <input id="email" type="email" className="input" value={form.email} onChange={set("email")} {...inv("email")} />
        </Field>
        <Field label="Department" name="department" error={errors.department}>
          <input id="department" className="input" list="department-list" value={form.department} onChange={set("department")} {...inv("department")} />
          <datalist id="department-list">
            {departments.map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>
        </Field>
        <Field label="Semester" name="semester">
          <select id="semester" className="input" value={form.semester} onChange={set("semester")}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <option key={n} value={n}>
                Semester {n}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Attendance (%)" name="attendance_percentage" error={errors.attendance_percentage} hint="Share of classes attended, 0 to 100.">
          <input id="attendance_percentage" inputMode="decimal" className="input" value={form.attendance_percentage} onChange={set("attendance_percentage")} {...inv("attendance_percentage")} />
        </Field>
        <Field label="Study hours per week" name="study_hours_per_week" error={errors.study_hours_per_week} hint="Hours of self-study outside class.">
          <input id="study_hours_per_week" inputMode="decimal" className="input" value={form.study_hours_per_week} onChange={set("study_hours_per_week")} {...inv("study_hours_per_week")} />
        </Field>
        <Field label="Backlogs" name="backlogs" error={errors.backlogs} hint="Subjects not yet cleared. Use 0 if none.">
          <input id="backlogs" inputMode="numeric" className="input" value={form.backlogs} onChange={set("backlogs")} {...inv("backlogs")} />
        </Field>
        <Field label="Previous semester result (%)" name="previous_semester_percentage" error={errors.previous_semester_percentage} hint="Optional. Leave empty if not known.">
          <input id="previous_semester_percentage" inputMode="decimal" className="input" value={form.previous_semester_percentage} onChange={set("previous_semester_percentage")} {...inv("previous_semester_percentage")} />
        </Field>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn btn-outline" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Saving..." : student ? "Save changes" : "Add student"}
        </button>
      </div>
    </form>
  );
}
