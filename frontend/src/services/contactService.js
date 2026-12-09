import apiClient from "./apiClient.js";
export async function fetchContacts(params={}){const {data}=await apiClient.get("/contacts",{params});return data.data;}
export async function fetchContact(id){const {data}=await apiClient.get(`/contacts/${id}`);return data.data.contact;}
export async function createContact(payload){const {data}=await apiClient.post("/contacts",payload);return data.data.contact;}
export async function updateContact(id,payload){const {data}=await apiClient.put(`/contacts/${id}`,payload);return data.data.contact;}
export async function archiveContact(id){const {data}=await apiClient.delete(`/contacts/${id}`);return data.data.contact;}
