import axios from "axios";

export const TOKEN_KEY = "spa_token";
export const USER_KEY = "spa_user";
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

const api = axios.create({ baseURL: API_URL, timeout: 20000 });

// Send the login token with every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token is no longer valid, go back to the login page
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url ?? "";
    if (error.response?.status === 401 && !url.includes("/auth/login")) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// Short helpers that return only the data
export const get = (url, params) => api.get(url, { params }).then((r) => r.data);
export const post = (url, body) => api.post(url, body).then((r) => r.data);
export const put = (url, body) => api.put(url, body).then((r) => r.data);
export const del = (url) => api.delete(url).then((r) => r.data);

/** Turn any error into one clear sentence for the screen. */
export function errorMessage(error) {
  if (!error.response) {
    return `Cannot reach the server at ${API_URL}. Start the backend and try again.`;
  }
  const detail = error.response.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d) => `${(d.loc ?? []).slice(1).join(" ") || "Input"}: ${d.msg}`)
      .join(". ");
  }
  return "Something went wrong. Please try again.";
}

export default api;
