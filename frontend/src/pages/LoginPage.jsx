import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import AuthLayout, { PasswordField } from "../components/auth/AuthLayout.jsx";

export default function LoginPage() {
 const { login } = useAuth();
 const navigate = useNavigate();
 const location = useLocation();
 const [form, setForm] = useState({ email: "", password: "" });
 const [error, setError] = useState("");
 const [busy, setBusy] = useState(false);
 const notice = location.state?.message || "";

 async function submit(event) {
  event.preventDefault();
  setError("");
  setBusy(true);
  try {
   await login(form);
   navigate(location.state?.from?.pathname || "/dashboard", { replace: true });
  } catch (e) {
   setError(e.response?.data?.message || "Unable to log in.");
  } finally {
   setBusy(false);
  }
 }

 return (
  <AuthLayout
   title="Sign in"
   subtitle="Access your MarketPulse CRM, intent insights, and campaign workspace."
   footer={
    <p>
     New to MarketPulse? <Link to="/register">Create an account</Link>
    </p>
   }
  >
   {notice && <p className="auth-notice" role="status">{notice}</p>}
   <form onSubmit={submit}>
    <label>
     Email
     <input
      type="email"
      autoComplete="username"
      placeholder="you@company.com"
      required
      value={form.email}
      onChange={e => setForm({ ...form, email: e.target.value })}
     />
    </label>
    <PasswordField
     autoComplete="current-password"
     placeholder="Enter your password"
     required
     value={form.password}
     onChange={e => setForm({ ...form, password: e.target.value })}
    />
    {error && <p className="error" role="alert">{error}</p>}
    <button type="submit" disabled={busy}>
     {busy ? "Signing in..." : "Sign in"}
    </button>
   </form>
  </AuthLayout>
 );
}
