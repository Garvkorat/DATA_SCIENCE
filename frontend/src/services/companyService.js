import apiClient from "./apiClient.js";

export async function fetchCompanies(params = {}) {
 const { data } = await apiClient.get("/companies", { params });
 return data.data;
}
export async function fetchCompany(id) {
 const { data } = await apiClient.get(`/companies/${id}`);
 return data.data.company;
}
export async function createCompany(payload) {
 const { data } = await apiClient.post("/companies", payload);
 return data.data.company;
}
export async function updateCompany(id, payload) {
 const { data } = await apiClient.put(`/companies/${id}`, payload);
 return data.data.company;
}
export async function archiveCompany(id) {
 const { data } = await apiClient.delete(`/companies/${id}`);
 return data.data.company;
}

export async function restoreCompany(id) {
 const { data } = await apiClient.post(`/companies/${id}/restore`);
 return data.data.company;
}

export async function fetchAssignableOwners() {
 const { data } = await apiClient.get("/companies/owners");
 return data.data.owners;
}
\nexport async function recalculateCompanyIntentScore(id) {\n const { data } = await apiClient.post(`/intent/companies/${id}/recalculate`);\n return data.data.intent;\n}\n