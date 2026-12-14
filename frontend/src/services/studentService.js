import { del, get, post, put } from "./api";

// Students (note the "/" at the end of collection URLs)
export const listStudents = (params) => get("/students/", params);
export const getStudent = (id) => get(`/students/${id}`);
export const createStudent = (data) => post("/students/", data);
export const updateStudent = (id, data) => put(`/students/${id}`, data);
export const deleteStudent = (id) => del(`/students/${id}`);
export const getFilterOptions = () => get("/students/filters/options");

// Marks
export const getStudentMarks = (studentId) => get(`/marks/student/${studentId}`);
export const createMark = (data) => post("/marks/", data);
export const updateMark = (id, data) => put(`/marks/${id}`, data);
export const deleteMark = (id) => del(`/marks/${id}`);

// Subjects
export const listSubjects = (params) => get("/subjects/", params);
export const createSubject = (data) => post("/subjects/", data);
export const updateSubject = (id, data) => put(`/subjects/${id}`, data);
export const deleteSubject = (id) => del(`/subjects/${id}`);
