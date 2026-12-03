/**
 * API configuration matching the existing Python Starlette backend.
 *
 * In Vite development mode (npm run dev), requests to `/api/*` are proxied
 * automatically to `http://127.0.0.1:8000` (see vite.config.js).
 * You can also override the backend URL via VITE_API_BASE_URL in `.env`.
 */
export const BACKEND_TARGET_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const API_PREFIX = import.meta.env.VITE_API_BASE_URL
  ? import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, "")
  : import.meta.env.DEV
    ? ""
    : "http://127.0.0.1:8000";

export const API_ENDPOINTS = {
  health: `${API_PREFIX}/api/health`,
  modelStatus: `${API_PREFIX}/api/model/status`,
  modelReload: `${API_PREFIX}/api/model/reload`,
  predict: `${API_PREFIX}/api/predict`,
};
