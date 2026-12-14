import { get, post } from "./api";

export const login = (username, password) => post("/auth/login", { username, password });
export const getMe = () => get("/auth/me");
export const changePassword = (current_password, new_password) =>
  post("/auth/change-password", { current_password, new_password });
