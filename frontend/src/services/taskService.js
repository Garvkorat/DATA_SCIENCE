import apiClient from "./apiClient.js";
export async function fetchTasks(params={}) { const {data}=await apiClient.get("/tasks",{params}); return data.data; }
export async function fetchTask(id) { const {data}=await apiClient.get("/tasks/"+id); return data.data.task; }
export async function createTask(payload) { const {data}=await apiClient.post("/tasks",payload); return data.data.task; }
export async function updateTask(id,payload) { const {data}=await apiClient.put("/tasks/"+id,payload); return data.data.task; }
export async function changeTaskStatus(id,status) { const {data}=await apiClient.patch("/tasks/"+id+"/status",{status}); return data.data.task; }
export async function fetchTaskAssignees() { const {data}=await apiClient.get("/tasks/assignees"); return data.data.users; }
