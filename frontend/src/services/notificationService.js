import apiClient from "./apiClient.js";
export async function fetchNotifications(params={}) { const {data}=await apiClient.get("/notifications",{params}); return data.data; }
export async function fetchUnreadNotificationCount() { const {data}=await apiClient.get("/notifications/unread-count"); return data.data.unreadCount; }
export async function markNotificationRead(id) { const {data}=await apiClient.patch("/notifications/"+id+"/read"); return data.data.notification; }
export async function markAllNotificationsRead() { const {data}=await apiClient.patch("/notifications/read-all"); return data.data; }
