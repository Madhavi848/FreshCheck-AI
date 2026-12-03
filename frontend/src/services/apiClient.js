import { API_ENDPOINTS } from "../config/api";

/**
 * Safely parse JSON from a fetch Response.
 */
async function safeJson(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/**
 * Fetch current ML model readiness from GET /api/model/status.
 */
export async function fetchModelStatus() {
  const response = await fetch(API_ENDPOINTS.modelStatus, {
    method: "GET",
    headers: { Accept: "application/json" },
  });

  const data = await safeJson(response);
  if (!response.ok || !data) {
    throw new Error(
      data?.message || `Backend status check failed (HTTP ${response.status}).`
    );
  }
  return data;
}

/**
 * Ask backend to re-scan the models/ folder via POST /api/model/reload.
 */
export async function reloadModelService() {
  const response = await fetch(API_ENDPOINTS.modelReload, {
    method: "POST",
    headers: { Accept: "application/json" },
  });

  const data = await safeJson(response);
  if (!response.ok || !data) {
    throw new Error(
      data?.message || `Failed to reload model service (HTTP ${response.status}).`
    );
  }
  return data;
}

/**
 * Send a fruit image file to POST /api/predict using the `image` multipart field.
 *
 * Returns a normalized result object:
 * - { kind: "prediction", payload } when model is trained and returns HTTP 200
 * - { kind: "model_not_ready", payload } when placeholder ML service returns HTTP 503
 * - throws an Error for invalid uploads (400), server errors (500), or network failures
 */
export async function analyzeFruitImage(file) {
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(API_ENDPOINTS.predict, {
    method: "POST",
    body: formData,
  });

  const payload = await safeJson(response);

  // HTTP 503 from PlaceholderMLService is an expected, informative response
  if (response.status === 503 && payload?.status === "model_not_ready") {
    return {
      kind: "model_not_ready",
      httpStatus: response.status,
      payload,
    };
  }

  if (response.ok && payload?.status === "success") {
    return {
      kind: "prediction",
      httpStatus: response.status,
      payload,
    };
  }

  throw new Error(
    payload?.message ||
      `Prediction request failed with HTTP ${response.status}.`
  );
}
