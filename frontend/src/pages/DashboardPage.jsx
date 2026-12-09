import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
export default function DashboardPage() {
 const { user, logout } = useAuth(), navigate = useNavigate();
 async function signOut() { try { await logout(); } catch {} finally { navigate("/login", { replace: true }); } }
 return <main className="container"><p className="eyebrow">MARKETPULSE WORKSPACE</p><h1>Welcome, {user.name}</h1><p className="intro">Signed in as {user.role}.</p><p><Link to="/profile">Manage profile</Link></p>{user.role === "Admin" && <p><Link to="/admin/users">Manage users and roles</Link></p>}<button onClick={signOut}>Log out</button></main>;
}