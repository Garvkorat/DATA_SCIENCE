import axios from "axios";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  timeout: 10000,
  withCredentials: true,
  headers: { "Content-Type": "application/json" }
});

let csrfToken;
let csrfFetchedAt = 0;

apiClient.interceptors.request.use(async config => {
  const method = (config.method || "get").toUpperCase();
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    // The API and frontend are deployed on separate Render subdomains.
    // Read the CSRF token from the JSON response because the API cookie is
    // host-only and cannot be read by JavaScript on the frontend subdomain.
    if (!csrfToken || Date.now() - csrfFetchedAt > 90 * 60 * 1000) {
      const response = await apiClient.get("/auth/csrf");
      csrfToken = response.data?.data?.csrfToken;
      csrfFetchedAt = Date.now();
    }
    if (csrfToken) config.headers["X-CSRF-Token"] = csrfToken;
  }
  return config;
});

export async function getApiHealth() {
  const response = await apiClient.get("/health");
  return response.data;
}

export default apiClient;
