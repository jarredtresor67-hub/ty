import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("ellia_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401) {
      localStorage.removeItem("ellia_token");
      localStorage.removeItem("ellia_user");
    }
    return Promise.reject(err);
  }
);

export const fmtFCFA = (n) =>
  new Intl.NumberFormat("fr-FR").format(Number(n || 0)) + " FCFA";
