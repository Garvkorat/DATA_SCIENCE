import axios from "axios";
const apiClient = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api", timeout: 10000, withCredentials: true, headers: { "Content-Type": "application/json" } });
function readCookie(name) { return document.cookie.split("; ").find(row => row.startsWith(name + "="))?.split("=")[1]; }
apiClient.interceptors.request.use(config => {
 const method = (config.method || "get").toUpperCase();
 if (!["GET", "HEAD", "OPTIONS"].includes(method)) { const token = readCookie("mp_csrf"); if (token) config.headers["X-CSRF-Token"] = decodeURIComponent(token); }
 return config;
});
export async function getApiHealth() { const response = await apiClient.get("/health"); return response.data; }
export default apiClient;