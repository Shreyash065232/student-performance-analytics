import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import * as studentService from "../services/studentService";
import { errorMessage } from "../services/api";
import { useApi } from "../hooks/useApi";
import { useDebounce } from "../hooks/useDebounce";
import { useToast } from "../components/Toast.jsx";
import { percent } from "../utils/format";
import PageHeader from "../components/PageHeader";
import Card from "../components/Card";
import DataTable from "../components/DataTable";
import Pagination from "../components/Pagination";
import RiskBadge from "../components/RiskBadge";
import Modal from "../components/Modal";
import ConfirmDialog from "../components/ConfirmDialog";
import StudentForm from "../components/StudentForm";
import { Async, EmptyState } from "../components/StateView";

const PAGE_SIZE = 10;

export default function Students() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();

  // The filters live in the web address, so a refresh or a shared link keeps them.
  const search = params.get("search") ?? "";
  const department = params.get("department") ?? "";
  const semester = params.get("semester") ?? "";
  const risk = params.get("risk") ?? "";
  const sort = params.get("sort") ?? "name";
  const order = params.get("order") ?? "asc";
  const page = Number(params.get("page") ?? 1);

  function update(changes) {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === "" || value === null || value === undefined) next.delete(key);
      else next.set(key, value);
    });
    if (!("page" in changes)) next.delete("page"); // a new filter starts from page 1
    setParams(next, { replace: true });
  }

  const [searchText, setSearchText] = useState(search);
  const debouncedSearch = useDebounce(searchText);
  useEffect(() => {
    if (debouncedSearch !== search) update({ search: debouncedSearch });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const filters = useApi(() => studentService.getFilterOptions(), []);
  const list = useApi(
    () =>
      studentService.listStudents({
        ...(search && { search }),
        ...(department && { department }),
        ...(semester && { semester }),
        ...(risk && { risk }),
        sort_by: sort,
        order,
        page,
        page_size: PAGE_SIZE,
      }),
    [search, department, semester, risk, sort, order, page]
  );

  const [modal, setModal] = useState(null); // {type: "add" | "edit" | "delete", student}
  const [serverError, setServerError] = useState("");

  const closeModal = () => {
    setModal(null);
    setServerError("");
  };

  function handleSort(key) {
    if (sort === key) update({ order: order === "asc" ? "desc" : "asc", sort: key });
    else update({ sort: key, order: key === "score" ? "desc" : "asc" });
  }

  async function handleAdd(data) {
    try {
      const created = await studentService.createStudent(data);
      toast.success(`${created.name} was added. Now add their marks.`);
      closeModal();
      navigate(`/students/${created.id}`);
    } catch (err) {
      setServerError(errorMessage(err));
    }
  }

  async function handleEdit(data) {
    try {
      await studentService.updateStudent(modal.student.id, data);
      toast.success("Changes saved.");
      closeModal();
      list.reload();
      filters.reload();
    } catch (err) {
      setServerError(errorMessage(err));
    }
  }

  async function handleDelete() {
    try {
      await studentService.deleteStudent(modal.student.id);
      toast.success(`${modal.student.name} was deleted.`);
      closeModal();
      list.reload();
      filters.reload();
    } catch (err) {
      toast.error(errorMessage(err));
      closeModal();
    }
  }

  const columns = [
    {
      key: "name",
      header: "Student",
      sortKey: "name",
      render: (s) => (
        <div>
          <p className="font-semibold">{s.name}</p>
          <p className="text-xs text-ink-soft">{s.roll_number}</p>
        </div>
      ),
    },
    {
      key: "dept",
      header: "Department",
      sortKey: "semester",
      render: (s) => (
        <div>
          <p>{s.department}</p>
          <p className="text-xs text-ink-soft">Semester {s.semester}</p>
        </div>
      ),
    },
    {
      key: "attendance",
      header: "Attendance",
      sortKey: "attendance",
      render: (s) => (
        <span className={s.attendance_percentage < 75 ? "font-semibold text-high" : ""}>
          {percent(s.attendance_percentage)}
        </span>
      ),
    },
    { key: "score", header: "Score", sortKey: "score", render: (s) => percent(s.overall_score) },
    {
      key: "risk",
      header: "Risk",
      sortKey: "risk",
      render: (s) => (
        <div className="space-y-1">
          <RiskBadge level={s.risk_level} />
          {s.pass_probability !== null && (
            <p className="text-xs text-ink-soft">{percent(s.pass_probability, 0)} chance of passing</p>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      align: "right",
      render: (s) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-ghost" aria-label={`Edit ${s.name}`} onClick={() => setModal({ type: "edit", student: s })}>
            <Pencil className="h-4 w-4" />
          </button>
          <button className="btn btn-ghost hover:!text-high" aria-label={`Delete ${s.name}`} onClick={() => setModal({ type: "delete", student: s })}>
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  const hasFilters = search || department || semester || risk;

  return (
    <>
      <PageHeader title="Students" subtitle="Search, filter and open a student to see marks and predictions.">
        <button className="btn btn-primary" onClick={() => setModal({ type: "add" })}>
          <Plus className="h-4 w-4" /> Add student
        </button>
      </PageHeader>

      <Card className="mb-4 !p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
          <div className="relative">
            <label htmlFor="search" className="sr-only">Search students</label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
            <input id="search" className="input pl-9" placeholder="Search by name, roll number or email" value={searchText} onChange={(e) => setSearchText(e.target.value)} />
          </div>
          <div>
            <label htmlFor="department-filter" className="sr-only">Department</label>
            <select id="department-filter" className="input" value={department} onChange={(e) => update({ department: e.target.value })}>
              <option value="">All departments</option>
              {filters.data?.departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="semester-filter" className="sr-only">Semester</label>
            <select id="semester-filter" className="input" value={semester} onChange={(e) => update({ semester: e.target.value })}>
              <option value="">All semesters</option>
              {filters.data?.semesters.map((n) => (
                <option key={n} value={n}>Semester {n}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="risk-filter" className="sr-only">Risk level</label>
            <select id="risk-filter" className="input" value={risk} onChange={(e) => update({ risk: e.target.value })}>
              <option value="">Any risk level</option>
              <option value="High">High risk</option>
              <option value="Medium">Medium risk</option>
              <option value="Low">Low risk</option>
              <option value="Unknown">No prediction yet</option>
            </select>
          </div>
          <button
            className="btn btn-outline"
            disabled={!hasFilters}
            onClick={() => {
              setSearchText("");
              setParams({}, { replace: true });
            }}
          >
            Clear filters
          </button>
        </div>
      </Card>

      <Card className="!p-0 overflow-hidden">
        <Async state={list}>
          {(data) =>
            data.total === 0 ? (
              <EmptyState
                title={hasFilters ? "No students match these filters" : "No students yet"}
                text={hasFilters ? "Try a different search or clear the filters." : "Add your first student to get started."}
                action={
                  hasFilters ? (
                    <button className="btn btn-outline" onClick={() => { setSearchText(""); setParams({}, { replace: true }); }}>
                      Clear filters
                    </button>
                  ) : (
                    <button className="btn btn-primary" onClick={() => setModal({ type: "add" })}>
                      <Plus className="h-4 w-4" /> Add student
                    </button>
                  )
                }
              />
            ) : (
              <>
                <DataTable columns={columns} rows={data.items} rowKey="id" sortBy={sort === "name" || sort === "semester" || sort === "attendance" || sort === "score" || sort === "risk" ? sort : null} order={order} onSort={handleSort} onRowClick={(s) => navigate(`/students/${s.id}`)} />
                <Pagination page={data.page} pages={data.pages} total={data.total} pageSize={data.page_size} onPage={(p) => update({ page: p })} />
              </>
            )
          }
        </Async>
      </Card>

      {modal?.type === "add" && (
        <Modal title="Add student" onClose={closeModal} wide>
          <StudentForm departments={filters.data?.departments} onSubmit={handleAdd} onCancel={closeModal} serverError={serverError} />
        </Modal>
      )}
      {modal?.type === "edit" && (
        <Modal title={`Edit ${modal.student.name}`} onClose={closeModal} wide>
          <StudentForm student={modal.student} departments={filters.data?.departments} onSubmit={handleEdit} onCancel={closeModal} serverError={serverError} />
        </Modal>
      )}
      {modal?.type === "delete" && (
        <ConfirmDialog
          title="Delete this student?"
          message={`${modal.student.name} (${modal.student.roll_number}) and all their marks and predictions will be removed. This cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={closeModal}
        />
      )}
    </>
  );
}
