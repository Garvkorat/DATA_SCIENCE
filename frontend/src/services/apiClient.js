import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL || "/api";
const apiClient = axios.create({
 baseURL,
 timeout: 10000,
 withCredentials: true,
 headers: { "Content-Type": "application/json" }
});

let csrfTokenMemory = "";
let pendingCsrfRequest = null;

function readCookie(name) {
 return document.cookie.split("; ").find(row => row.startsWith(name + "="))?.split("=")[1];
}

async function ensureCsrfToken() {
 const cookieToken = readCookie("mp_csrf");
 if (cookieToken) {
  const decoded = decodeURIComponent(cookieToken);
  csrfTokenMemory = decoded;
  return decoded;
 }
 if (csrfTokenMemory) return csrfTokenMemory;
 if (!pendingCsrfRequest) {
  pendingCsrfRequest = apiClient
   .get("/auth/csrf")
   .then(response => {
    const token = response.data?.data?.csrfToken || "";
    if (token) csrfTokenMemory = token;
    return csrfTokenMemory;
   })
   .finally(() => {
    pendingCsrfRequest = null;
   });
 }
 return pendingCsrfRequest;
}

apiClient.interceptors.request.use(async config => {
 const method = (config.method || "get").toUpperCase();
 if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
  const token = await ensureCsrfToken();
  if (token) config.headers["X-CSRF-Token"] = token;
 }
 return config;
});

apiClient.interceptors.response.use(response => {
 const token = response.data?.data?.csrfToken;
 if (token && typeof token === "string") csrfTokenMemory = token;
 return response;
});

export async function getApiHealth() {
 const response = await apiClient.get("/health");
 return response.data;
}

export default apiClient;
