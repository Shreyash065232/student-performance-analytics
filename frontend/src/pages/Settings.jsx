import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import * as studentService from "../services/studentService";
import { changePassword } from "../services/authService";
import { API_URL, errorMessage } from "../services/api";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../hooks/useAuth.jsx";
import { useToast } from "../components/Toast.jsx";
import PageHeader from "../components/PageHeader";
import Card from "../components/Card";
import DataTable from "../components/DataTable";
import Field from "../components/Field";
import Modal from "../components/Modal";
import ConfirmDialog from "../components/ConfirmDialog";
import { Async, EmptyState } from "../components/StateView";

function SubjectForm({ subject, departments, onSubmit, onCancel, serverError }) {
  const [form, setForm] = useState({
    name: subject?.name ?? "",
    code: subject?.code ?? "",
    semester: String(subject?.semester ?? 1),
    department: subject?.department ?? "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    const found = {};
    if (!form.name.trim()) found.name = "Enter the subject name.";
    if (!form.code.trim()) found.code = "Enter a subject code.";
    if (!form.department.trim()) found.department = "Enter a department.";
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await onSubmit({ name: form.name.trim(), code: form.code.trim(), semester: Number(form.semester), department: form.department.trim() });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {serverError && (
        <p className="mb-4 rounded-lg bg-high-tint p-3 text-sm font-medium text-high" role="alert">{serverError}</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Subject name" name="subject-name" error={errors.name} className="sm:col-span-2">
          <input id="subject-name" className="input" value={form.name} onChange={set("name")} />
        </Field>
        <Field label="Code" name="subject-code" error={errors.code} hint="Must be unique, like CA301.">
          <input id="subject-code" className="input" value={form.code} onChange={set("code")} />
        </Field>
        <Field label="Semester" name="subject-semester">
          <select id="subject-semester" className="input" value={form.semester} onChange={set("semester")}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <option key={n} value={n}>Semester {n}</option>
            ))}
          </select>
        </Field>
        <Field label="Department" name="subject-department" error={errors.department} className="sm:col-span-2">
          <input id="subject-department" className="input" list="subject-dept-list" value={form.department} onChange={set("department")} />
          <datalist id="subject-dept-list">
            {departments.map((d) => <option key={d} value={d} />)}
          </datalist>
        </Field>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn btn-outline" onClick={onCancel} disabled={saving}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Saving..." : subject ? "Save changes" : "Add subject"}
        </button>
      </div>
    </form>
  );
}

function Subjects() {
  const toast = useToast();
  const [department, setDepartment] = useState("");
  const [semester, setSemester] = useState("");
  const subjects = useApi(
    () => studentService.listSubjects({ ...(department && { department }), ...(semester && { semester }) }),
    [department, semester]
  );
  const allSubjects = useApi(() => studentService.listSubjects(), [subjects.data]);
  const departments = [...new Set((allSubjects.data ?? []).map((s) => s.department))];

  const [modal, setModal] = useState(null);
  const [serverError, setServerError] = useState("");
  const closeModal = () => { setModal(null); setServerError(""); };

  async function save(data) {
    try {
      if (modal.type === "edit") await studentService.updateSubject(modal.subject.id, data);
      else await studentService.createSubject(data);
      toast.success("Subject saved.");
      closeModal();
      subjects.reload();
    } catch (err) {
      setServerError(errorMessage(err));
    }
  }

  async function remove() {
    try {
      await studentService.deleteSubject(modal.subject.id);
      toast.success("Subject deleted.");
      closeModal();
      subjects.reload();
    } catch (err) {
      toast.error(errorMessage(err));
      closeModal();
    }
  }

  const columns = [
    { key: "name", header: "Subject", render: (s) => <span className="font-semibold">{s.name}</span> },
    { key: "code", header: "Code" },
    { key: "department", header: "Department" },
    { key: "semester", header: "Semester" },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      align: "right",
      render: (s) => (
        <div className="flex justify-end gap-1">
          <button className="btn btn-ghost" aria-label={`Edit ${s.name}`} onClick={() => setModal({ type: "edit", subject: s })}>
            <Pencil className="h-4 w-4" />
          </button>
          <button className="btn btn-ghost hover:!text-high" aria-label={`Delete ${s.name}`} onClick={() => setModal({ type: "delete", subject: s })}>
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <Card
      title="Subjects"
      subtitle="Marks are entered per subject. Add the subjects taught in each department and semester."
      className="!p-0 overflow-hidden"
      action={
        <button className="btn btn-primary m-4 mb-0 sm:m-5 sm:mb-0" onClick={() => setModal({ type: "add" })}>
          <Plus className="h-4 w-4" /> Add subject
        </button>
      }
    >
      <div className="flex flex-wrap gap-3 px-4 pb-3 pt-3 sm:px-5">
        <div>
          <label htmlFor="subject-dept-filter" className="sr-only">Department</label>
          <select id="subject-dept-filter" className="input" value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value="">All departments</option>
            {departments.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="subject-sem-filter" className="sr-only">Semester</label>
          <select id="subject-sem-filter" className="input" value={semester} onChange={(e) => setSemester(e.target.value)}>
            <option value="">All semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>Semester {n}</option>)}
          </select>
        </div>
      </div>

      <Async state={subjects}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title="No subjects found" text="Add a subject so you can enter marks." />
          ) : (
            <DataTable columns={columns} rows={rows} rowKey="id" />
          )
        }
      </Async>

      {(modal?.type === "add" || modal?.type === "edit") && (
        <Modal title={modal.type === "add" ? "Add subject" : `Edit ${modal.subject.name}`} onClose={closeModal}>
          <SubjectForm subject={modal.subject} departments={departments} onSubmit={save} onCancel={closeModal} serverError={serverError} />
        </Modal>
      )}
      {modal?.type === "delete" && (
        <ConfirmDialog
          title="Delete this subject?"
          message={`${modal.subject.name} (${modal.subject.code}) will be removed. A subject that already has marks cannot be deleted.`}
          onConfirm={remove}
          onCancel={closeModal}
        />
      )}
    </Card>
  );
}

function PasswordCard() {
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (next.length < 6) return setError("The new password needs at least 6 characters.");
    setBusy(true);
    try {
      await changePassword(current, next);
      toast.success("Password changed.");
      setCurrent("");
      setNext("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="Change password" subtitle="Do this once if you still use the demo password.">
      <form onSubmit={handleSubmit} className="max-w-sm space-y-4" noValidate>
        {error && <p className="rounded-lg bg-high-tint p-3 text-sm font-medium text-high" role="alert">{error}</p>}
        <Field label="Current password" name="current-password">
          <input id="current-password" type="password" className="input" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <Field label="New password" name="new-password" hint="At least 6 characters.">
          <input id="new-password" type="password" className="input" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        </Field>
        <button className="btn btn-primary" disabled={busy || !current || !next}>
          {busy ? "Saving..." : "Change password"}
        </button>
      </form>
    </Card>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  return (
    <>
      <PageHeader title="Settings" subtitle="Manage subjects and your account." />
      <div className="space-y-6">
        <Subjects />
        <div className="grid gap-6 lg:grid-cols-2">
          <PasswordCard />
          <Card title="About this app">
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-ink-soft">Signed in as</dt>
                <dd className="font-semibold">{user?.full_name} ({user?.role})</dd>
              </div>
              <div>
                <dt className="text-ink-soft">Backend address</dt>
                <dd className="font-semibold">{API_URL}</dd>
              </div>
              <div>
                <dt className="text-ink-soft">API documentation</dt>
                <dd>
                  <a className="font-semibold text-brand hover:underline" href={`${API_URL}/docs`} target="_blank" rel="noreferrer">
                    Open {API_URL}/docs
                  </a>
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
