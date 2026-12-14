import { get } from "./api";

export const getOverview = () => get("/analytics/overview");
export const getPerformance = () => get("/analytics/performance");
export const getAttendance = () => get("/analytics/attendance");
export const getRisk = () => get("/analytics/risk");
