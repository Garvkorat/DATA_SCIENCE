import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import NotificationBell from "../components/notifications/NotificationBell.jsx";
export default function DashboardPage() {
 const { user, logout } = useAuth(), navigate = useNavigate();
 async function signOut() { try { await logout(); } catch {} finally { navigate("/login", { replace: true }); } }
 return <main className="container"><p className="eyebrow">MARKETPULSE WORKSPACE</p><h1>Welcome, {user.name}</h1><p className="intro">Signed in as {user.role}.</p><NotificationBell/><nav className="dashboard-links"><Link to="/companies">Manage company accounts</Link>{["Admin","Sales Manager","Sales Representative"].includes(user.role)&&<><Link to="/contacts">Manage contacts</Link><Link to="/leads">Manage leads</Link><Link to="/activities">Website activity</Link><Link to="/tasks">Manage tasks</Link></>}<Link to="/demo">Open demo website</Link><Link to="/profile">Manage profile</Link>{user.role === "Admin" && <Link to="/admin/users">Manage users and roles</Link>}</nav><button onClick={signOut}>Log out</button></main>;
}
