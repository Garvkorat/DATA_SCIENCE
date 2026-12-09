import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
export default function LoginPage() {
 const { login } = useAuth(), navigate = useNavigate(), location = useLocation();
 const [form, setForm] = useState({ email: "", password: "" }), [error, setError] = useState(""), [busy, setBusy] = useState(false);
 async function submit(event) { event.preventDefault(); setError(""); setBusy(true); try { await login(form); navigate(location.state?.from?.pathname || "/dashboard", { replace: true }); } catch (e) { setError(e.response?.data?.message || "Unable to log in."); } finally { setBusy(false); } }
 return <main className="auth-card"><p className="eyebrow">MARKETPULSE</p><h1>Sign in</h1><form onSubmit={submit}><label>Email<input type="email" autoComplete="username" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label><label>Password<input type="password" autoComplete="current-password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></label>{error && <p className="error" role="alert">{error}</p>}<button disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button></form><p><Link to="/register">Create an account</Link></p></main>;
}