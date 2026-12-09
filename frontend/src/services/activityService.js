import apiClient from "./apiClient.js";

export async function fetchActivities(params = {}) {
 const { data } = await apiClient.get("/activities", { params });
 return data.data;
}

export async function submitWebsiteActivity(payload) {
 const { data } = await apiClient.post("/activities", payload);
 return data.data;
}
