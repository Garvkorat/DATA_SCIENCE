import apiClient from "./apiClient.js";
export async function fetchCampaigns(params = {}) { const { data } = await apiClient.get("/campaigns", { params }); return data.data; }
export async function createCampaign(payload) { const { data } = await apiClient.post("/campaigns", payload); return data.data; }
export async function fetchCampaign(id) { const { data } = await apiClient.get(`/campaigns/${id}`); return data.data.campaign; }
export async function updateCampaign(id, payload) { const { data } = await apiClient.put(`/campaigns/${id}`, payload); return data.data; }
export async function fetchCampaignAudience(id, params = {}) { const { data } = await apiClient.get(`/campaigns/${id}/audience`, { params }); return data.data; }
export async function refreshCampaignAudience(id) { const { data } = await apiClient.post(`/campaigns/${id}/audience/refresh`); return data.data; }
export async function fetchCampaignPerformance(id) { const { data } = await apiClient.get(`/campaigns/${id}/performance`); return data.data.performance; }
export async function archiveCampaign(id) { const { data } = await apiClient.delete(`/campaigns/${id}`); return data.data.campaign; }
export async function fetchCampaignAttributionOptions(companyId) { const { data } = await apiClient.get("/campaigns/attribution-options", { params: { companyId } }); return data.data.campaigns; }
