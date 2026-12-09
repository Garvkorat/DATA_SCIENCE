import { useCallback,useEffect,useState } from "react";
import { Link } from "react-router-dom";
import { fetchNotifications,fetchUnreadNotificationCount,markAllNotificationsRead } from "../services/notificationService.js";
import NotificationList from "../components/notifications/NotificationList.jsx";
import NotificationBell from "../components/notifications/NotificationBell.jsx";
export default function NotificationsPage(){
 const [notifications,setNotifications]=useState([]),[unread,setUnread]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const load=useCallback(async()=>{setLoading(true);try{const [result,count]=await Promise.all([fetchNotifications({page:1,limit:100}),fetchUnreadNotificationCount()]);setNotifications(result.notifications);setUnread(count);}catch(e){setError(e.response?.data?.message||"Unable to load notification history.");}finally{setLoading(false);}},[]);
 useEffect(()=>{load();},[load]);
 function onRead(id){setNotifications(items=>items.map(item=>(item.id||item._id)===id?({...item,readAt:new Date().toISOString()}):item));setUnread(value=>Math.max(0,value-1));}
 async function markAll(){try{await markAllNotificationsRead();setNotifications(items=>items.map(item=>({...item,readAt:item.readAt||new Date().toISOString()})));setUnread(0);}catch(e){setError("Unable to mark all notifications read.");}}
 return <main className="container wide-container"><div className="page-heading"><div><p className="eyebrow">MARKETPULSE WORKSPACE</p><h1>Notifications</h1><p className="intro">Persistent notification history, including alerts received while offline.</p></div><NotificationBell/></div><nav className="dashboard-links"><Link to="/dashboard">Dashboard</Link><Link to="/tasks">Tasks</Link></nav><div className="notification-history-heading"><strong>{unread} unread</strong><button className="secondary-button" disabled={!unread} onClick={markAll}>Mark all read</button></div>{error&&<p className="error" role="alert">{error}</p>}{loading?<section className="status-card">Loading notification history…</section>:<NotificationList notifications={notifications} onRead={onRead}/>}</main>;
}
