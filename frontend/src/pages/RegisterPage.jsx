import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function RegisterPage() {
 const { register } = useAuth(), navigate = useNavigate();
 const [form, setForm] = useState({ name: "", email: "", password: "" });
 const [error, setError] = useState(""), [busy, setBusy] = useState(false), [showPassword, setShowPassword] = useState(false);
 const strongPassword = form.password.length >= 8;
 async function submit(event) {
  event.preventDefault(); setError(""); setBusy(true);
  try { await register(form); navigate("/login", { replace: true, state: { message: "Account created. Please sign in." } }); }
  catch (e) { setError(e.response?.data?.message || "Unable to create your account. Please try again."); }
  finally { setBusy(false); }
 }
 return <main className="auth-screen auth-register">
  <div className="auth-glow auth-glow-one" /><div className="auth-glow auth-glow-two" />
  <section className="auth-showcase">
   <Link className="auth-brand" to="/"><span className="auth-brand-mark">M</span><span>MarketPulse<small>SALES INTELLIGENCE</small></span></Link>
   <div className="auth-showcase-copy">
    <span className="auth-overline"><i /> YOUR NEXT CHAPTER STARTS HERE</span>
    <h1>Make your sales<br/>work <em>smarter.</em></h1>
    <p>Bring customer signals, account insights, and team follow-ups together in one focused workspace.</p>
    <div className="auth-benefit-list"><div><b>01</b><span><strong>See the full picture</strong><small>Keep companies, contacts, and leads connected.</small></span></div><div><b>02</b><span><strong>Spot buying signals</strong><small>Understand engagement with intent scoring.</small></span></div><div><b>03</b><span><strong>Move as one team</strong><small>Turn insights into timely follow-ups.</small></span></div></div>
   </div>
   <div className="auth-showcase-bottom"><span>◈ &nbsp;One workspace. Clearer opportunities.</span><span>MARKETPULSE © 2026</span></div>
  </section>
  <section className="auth-form-side">
   <div className="auth-mobile-brand"><span className="auth-brand-mark">M</span><b>MarketPulse</b></div>
   <div className="auth-form-card">
    <div className="auth-form-heading"><span className="auth-form-icon">✦</span><span className="auth-overline">GET STARTED</span><h2>Create your<br/><em>account.</em></h2><p>Set up your profile and join your team's workspace.</p></div>
    <form className="auth-form" onSubmit={submit}>
     <label>Full name<span className="auth-input-wrap"><span>♙</span><input type="text" autoComplete="name" placeholder="Your name" required minLength="2" maxLength="80" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}/></span></label>
     <label>Work email<span className="auth-input-wrap"><span>✉</span><input type="email" autoComplete="email" placeholder="you@company.com" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}/></span></label>
     <label>Password<span className="auth-input-wrap"><span>▣</span><input type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Create a strong password" required minLength="8" maxLength="72" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}/><button className="auth-password-toggle" type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button></span><small className={strongPassword ? "auth-password-hint is-valid" : "auth-password-hint"}>{strongPassword ? "✓ Password length looks good" : "Password must be at least 8 characters."}</small></label>
     {error && <p className="auth-error" role="alert">{error}</p>}
     <button className="auth-submit" type="submit" disabled={busy || !strongPassword}>{busy ? <><span className="auth-spinner"/> Creating account...</> : <>Create your account <span>→</span></>}</button>
    </form>
    <p className="auth-switch">Already have an account? <Link to="/login">Sign in <span>→</span></Link></p>
    <div className="auth-security"><span>▣</span> Your details are protected with secure authentication.</div>
   </div>
   <div className="auth-side-footer"><Link to="/">← Back to home</Link><span>Designed for better decisions.</span></div>
  </section>
 </main>;
}
