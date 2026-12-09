import apiClient from "./apiClient.js";

export async function getDashboardAnalytics({ startDate, endDate } = {}) {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  const response = await apiClient.get("/analytics/dashboard", { params });
  return response.data.data;
}
