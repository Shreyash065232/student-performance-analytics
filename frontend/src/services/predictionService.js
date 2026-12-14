import { get, post } from "./api";

export const predictStudent = (student_id) => post("/predict/", { student_id });
export const predictWhatIf = (data) => post("/predict/what-if", data);
export const refreshAllPredictions = () => post("/predict/refresh-all");
export const getModelInfo = () => get("/predict/model-info");
export const getPredictionHistory = (studentId) => get(`/predict/student/${studentId}/history`);
