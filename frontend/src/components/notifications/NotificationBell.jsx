import { useEffect,useState } from "react";
import { Link } from "react-router-dom";
import { io } from "socket.io-client";
import { useAuth } from "../../context/AuthContext.jsx";
import { fetchNotifications,fetchUnreadNotificationCount,markAllNotificationsRead } from "../../services/notificationService.js";
import NotificationItem from "./NotificationItem.jsx";
const SOCKET_URL=(import.meta.env.VITE_API_BASE_URL||"http://localhost:5000/api").replace(/\/api\/?$/,"");
export default function NotificationBell(){
 const {user}=useAuth();
 const [open,setOpen]=useState(false),[count,setCount]=useState(0),[items,setItems]=useState([]),[error,setError]=useState("");
 async function refresh(){try{const [unread,result]=await Promise.all([fetchUnreadNotificationCount(),fetchNotifications({page:1,limit:5})]);setCount(unread);setItems(result.notifications);}catch(e){setError(e.response?.data?.message||"Unable to load notifications.");}}
 useEffect(()=>{if(!user)return;let active=true;const socket=io(SOCKET_URL,{withCredentials:true,reconnection:true});fetchUnreadNotificationCount().then(value=>{if(active)setCount(value);}).catch(()=>{});socket.on("notification:new",notification=>{if(!active)return;setItems(previous=>[notification,...previous.filter(item=>item.id!==notification.id)].slice(0,5));setCount(value=>value+1);});socket.on("connect_error",()=>{if(active)setError("Realtime connection unavailable. Notification history remains available.");});return()=>{active=false;socket.disconnect();};},[user?._id]);
 async function markAll(){try{await markAllNotificationsRead();setCount(0);setItems(items.map(item=>({...item,readAt:new Date().toISOString()})));}catch(e){setError("Unable to mark notifications read.");}}
 function onRead(id){setItems(previous=>previous.map(item=>(item.id||item._id)===id?{...item,readAt:new Date().toISOString()}:item));setCount(value=>Math.max(0,value-1));}
 if(!user)return null;
 return <div className="notification-bell-wrap"><button className="notification-bell" aria-label={"Notifications, "+count+" unread"} onClick={()=>{setOpen(value=>!value);if(!open)refresh();}}>Notifications {count>0&&<span className="notification-count">{count>99?"99+":count}</span>}</button>{open&&<section className="notification-popover"><div className="notification-popover-heading"><strong>Notifications</strong><button className="secondary-button" onClick={markAll} disabled={!count}>Mark all read</button></div>{error&&<p className="error">{error}</p>}{items.length?items.map(item=><NotificationItem key={item.id||item._id} notification={item} onRead={onRead}/>):<p className="empty-state">No notifications yet.</p>}<Link to="/notifications" onClick={()=>setOpen(false)}>View notification history</Link></section>}</div>;
}
