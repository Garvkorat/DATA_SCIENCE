import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function LoginPage() {
 const { login } = useAuth(), navigate = useNavigate(), location = useLocation();
 const [rememberEmail, setRememberEmail] = useState(() => {
  try { return localStorage.getItem("marketpulse_remember_email") === "true"; }
  catch { return false; }
 });
 const [form, setForm] = useState(() => {
  try { return { email: localStorage.getItem("marketpulse_saved_email") || "", password: "" }; }
  catch { return { email: "", password: "" }; }
 });
 const [error, setError] = useState(""), [busy, setBusy] = useState(false), [showPassword, setShowPassword] = useState(false);
 async function submit(event) {
  event.preventDefault(); setError(""); setBusy(true);
  try {
   try {
    if (rememberEmail) {
     localStorage.setItem("marketpulse_saved_email", form.email.trim());
     localStorage.setItem("marketpulse_remember_email", "true");
    } else {
     localStorage.removeItem("marketpulse_saved_email");
     localStorage.removeItem("marketpulse_remember_email");
    }
   } catch { /* Remember-email is optional when browser storage is unavailable. */ }
   await login(form);
   navigate(location.state?.from?.pathname || "/dashboard", { replace: true });
  }
  catch (e) { setError(e.response?.data?.message || "Unable to log in. Please check your details and try again."); }
  finally { setBusy(false); }
 }
 return <main className="auth-screen">
  <div className="auth-glow auth-glow-one" /><div className="auth-glow auth-glow-two" />
  <section className="auth-showcase">
   <Link className="auth-brand" to="/"><span className="auth-brand-mark">M</span><span>MarketPulse<small>SALES INTELLIGENCE</small></span></Link>
   <div className="auth-showcase-copy">
    <span className="auth-overline"><i /> INTELLIGENCE THAT MOVES BUSINESS</span>
    <h1>Turn every signal<br/>into your <em>next win.</em></h1>
    <p>One clear view of your accounts, customer activity, and sales opportunities. Make every follow-up count.</p>
    <div className="auth-mini-dashboard">
     <div className="auth-mini-top"><span>ACCOUNT INTELLIGENCE</span><b>● LIVE OVERVIEW</b></div>
     <div className="auth-mini-metrics"><div><small>High-intent accounts</small><strong>Priority</strong><em>Focus on the right buyers</em></div><div className="auth-mini-ring"><span>100</span><small>Score range</small></div></div>
     <div className="auth-mini-bars"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div>
     <div className="auth-mini-footer"><span>ACTIVITY SIGNALS</span><span>COMPANY INSIGHTS</span><span>SMARTER FOLLOW-UPS</span></div>
    </div>
   </div>
   <div className="auth-showcase-bottom"><span>◈ &nbsp;Built for teams that grow together</span><span>MARKETPULSE © 2026</span></div>
  </section>
  <section className="auth-form-side">
   <div className="auth-mobile-brand"><span className="auth-brand-mark">M</span><b>MarketPulse</b></div>
   <div className="auth-form-card">
    <div className="auth-form-heading"><span className="auth-form-icon">↗</span><span className="auth-overline">WELCOME BACK</span><h2>Sign in to your<br/><em>workspace.</em></h2><p>Enter your details to continue where your team left off.</p></div>
    {location.state?.message && <div className="auth-success" role="status">✓ {location.state.message}</div>}
    <form className="auth-form" onSubmit={submit} autoComplete="on">
     <label>Email address<span className="auth-input-wrap"><span>✉</span><input type="email" autoComplete="username" placeholder="you@company.com" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}/></span></label>
     <label>Password<span className="auth-input-wrap"><span>▣</span><input type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}/><button className="auth-password-toggle" type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button></span></label>
     <div className="auth-forgot-row"><Link to="/forgot-password">Forgot password?</Link></div>
     <label className="auth-remember">
      <input type="checkbox" checked={rememberEmail} onChange={e => setRememberEmail(e.target.checked)} />
      <span>Remember my email</span>
      <small>Use your browser password manager to save your password securely.</small>
     </label>
     {error && <p className="auth-error" role="alert">{error}</p>}
     <button className="auth-submit" type="submit" disabled={busy}>{busy ? <><span className="auth-spinner"/> Signing in...</> : <>Sign in to MarketPulse <span>→</span></>}</button>
    </form>
    <p className="auth-switch">New to MarketPulse? <Link to="/register">Create an account <span>→</span></Link></p>
    <div className="auth-security"><span>▣</span> Your workspace is protected with secure authentication.</div>
   </div>
   <div className="auth-side-footer"><Link to="/">← Back to home</Link><span>Designed for better decisions.</span></div>
  </section>
 </main>;
}
