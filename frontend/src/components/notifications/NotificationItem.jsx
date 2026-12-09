import { markNotificationRead } from "../../services/notificationService.js";
export default function NotificationItem({notification,onRead}) {
 async function read(){if(notification.readAt)return;try{await markNotificationRead(notification.id||notification._id);onRead?.(notification.id||notification._id);}catch{}}
 return <article className={"notification-item "+(!notification.readAt?"unread":"")}><div><strong>{notification.title}</strong><p>{notification.message}</p><small>{new Date(notification.createdAt).toLocaleString()}</small></div>{!notification.readAt&&<button className="secondary-button" onClick={read}>Mark read</button>}</article>;
}
