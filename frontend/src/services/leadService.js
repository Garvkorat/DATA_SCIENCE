import apiClient from "./apiClient.js";
export async function fetchLeads(params={}){const {data}=await apiClient.get("/leads",{params});return data.data;}
export async function fetchLead(id){const {data}=await apiClient.get(`/leads/${id}`);return data.data.lead;}
export async function createLead(payload){const {data}=await apiClient.post("/leads",payload);return data.data.lead;}
export async function updateLead(id,payload){const {data}=await apiClient.put(`/leads/${id}`,payload);return data.data.lead;}
export async function archiveLead(id){const {data}=await apiClient.delete(`/leads/${id}`);return data.data.lead;}
export async function changeLeadStatus(id,status,note=""){const {data}=await apiClient.patch(`/leads/${id}/status`,{status,note});return data.data.lead;}
export async function assignLead(id,assignedToId){const {data}=await apiClient.patch(`/leads/${id}/assignment`,{assignedToId});return data.data.lead;}
export async function addLeadInteraction(id,payload){const {data}=await apiClient.post(`/leads/${id}/interactions`,payload);return data.data.interaction;}
export async function fetchLeadInteractions(id,params={}){const {data}=await apiClient.get(`/leads/${id}/interactions`,{params});return data.data;}
