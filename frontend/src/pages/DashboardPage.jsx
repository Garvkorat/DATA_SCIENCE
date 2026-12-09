import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
export default function DashboardPage() {
 const { user, logout } = useAuth(), navigate = useNavigate();
 async function signOut() { try { await logout(); navigate("/login", { replace: true }); } catch { navigate("/login", { replace: true }); } }
 return <main className="container"><p className="eyebrow">MARKETPULSE WORKSPACE</p><h1>Welcome, {user.name}</h1><p className="intro">Signed in as {user.role}.</p><p><Link to="/profile">Manage profile</Link></p>{user.role === "Admin" && <p><Link to="/admin/users">User management API is available to administrators.</Link></p>}<button onClick={signOut}>Log out</button></main>;
}