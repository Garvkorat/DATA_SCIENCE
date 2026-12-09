import { Link, Route, Routes } from "react-router-dom";
import { getApiHealth } from "./services/apiClient.js";
import { useEffect, useState } from "react";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import RoleGuard from "./components/RoleGuard.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
function HomePage() {
 const [health, setHealth] = useState({ loading: true, data: null, error: "" });
 useEffect(() => { getApiHealth().then(data => setHealth({ loading: false, data, error: "" })).catch(() => setHealth({ loading: false, data: null, error: "Cannot reach backend. Check API and MongoDB." })); }, []);
 return <main className="container"><p className="eyebrow">B2B SALES & MARKETING INTELLIGENCE</p><h1>MarketPulse</h1><p className="intro">A workspace for company accounts, leads, buying signals and sales performance.</p><section className="status-card" aria-live="polite"><h2>API connection</h2>{health.loading && <p>Checking API...</p>}{health.error && <p className="error">{health.error}</p>}{health.data && <><p className="success">{health.data.message}</p><p>API: {health.data.data.status}</p><p>Database: {health.data.data.database}</p></>}</section><p><Link to="/login">Sign in</Link> · <Link to="/register">Create account</Link></p></main>;
}
function ForbiddenPage() { return <main className="container"><h1>Access denied</h1><p>You do not have permission to view this page.</p><Link to="/dashboard">Return to dashboard</Link></main>; }
function AboutPage() { return <main className="container"><h1>MarketPulse</h1><p className="intro">Phase 2 authentication and user management.</p><Link to="/">Home</Link></main>; }
export default function App() {
 return <AuthProvider><Routes>
  <Route path="/" element={<HomePage />} /><Route path="/about" element={<AboutPage />} /><Route path="/login" element={<LoginPage />} /><Route path="/register" element={<RegisterPage />} /><Route path="/forbidden" element={<ForbiddenPage />} />
  <Route element={<ProtectedRoute />}><Route path="/dashboard" element={<DashboardPage />} /><Route path="/profile" element={<ProfilePage />} /><Route element={<RoleGuard allowedRoles={["Admin"]} />}><Route path="/admin/users" element={<main className="container"><h1>Admin user API</h1><p>Manage users through the protected <code>/api/users</code> endpoints.</p></main>} /></Route></Route>
  <Route path="*" element={<main className="container"><h1>Page not found</h1><Link to="/">Go home</Link></main>} />
 </Routes></AuthProvider>;
}