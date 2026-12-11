import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,
  headers: { "Content-Type": "application/json" }
});

// Keep CSRF bootstrap requests separate from the main client so they can
// never inherit a stale token or recursively trigger the request interceptor.
const csrfClient = axios.create({
  baseURL,
  timeout: 15000,
  withCredentials: true,
  headers: { "Cache-Control": "no-cache", Pragma: "no-cache" }
});

async function fetchCsrfToken() {
  const response = await csrfClient.get("/auth/csrf", { params: { _: Date.now() } });
  const token = response.data?.data?.csrfToken;
  if (typeof token !== "string" || !token) {
    throw new Error("Unable to obtain a security token. Please refresh and try again.");
  }
  return token;
}

apiClient.interceptors.request.use(async config => {
  const method = (config.method || "get").toUpperCase();
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    // Fetch a fresh short-lived token for every state-changing request.
    // This avoids stale in-memory tokens after deployments or long-lived tabs.
    const token = await fetchCsrfToken();
    config.headers = config.headers || {};
    if (typeof config.headers.set === "function") config.headers.set("X-CSRF-Token", token);
    else config.headers["X-CSRF-Token"] = token;
  }
  return config;
});

export async function getApiHealth() {
  const response = await apiClient.get("/health");
  return response.data;
}

export default apiClient;
