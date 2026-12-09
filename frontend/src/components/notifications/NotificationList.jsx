import NotificationItem from "./NotificationItem.jsx";
export default function NotificationList({notifications,onRead}) {
 if(!notifications.length)return <p className="empty-state">No notifications found.</p>;
 return <div className="notification-list">{notifications.map(item=><NotificationItem key={item.id||item._id} notification={item} onRead={onRead}/>)}</div>;
}
