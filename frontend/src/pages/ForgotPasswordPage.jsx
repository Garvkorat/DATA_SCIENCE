import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../services/apiClient.js";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState("email");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function requestCode(event) {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try {
      const response = await apiClient.post("/auth/password-reset/request-code", { email: email.trim() });
      setMessage(response.data?.message || "If an account exists, a verification code has been sent.");
      setStep("verify");
    } catch (e) {
      setError(e.response?.data?.message || "Unable to send the verification code. Please try again.");
    } finally { setBusy(false); }
  }

  async function resetPassword(event) {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try {
      const response = await apiClient.post("/auth/password-reset/verify-and-reset", {
        email: email.trim(), code, newPassword
      });
      navigate("/login", { replace: true, state: { message: response.data?.message || "Password reset successfully. Please sign in." } });
    } catch (e) {
      setError(e.response?.data?.message || "Unable to reset password. Check the code and try again.");
    } finally { setBusy(false); }
  }

  return <main className="auth-screen">
    <div className="auth-glow auth-glow-one" /><div className="auth-glow auth-glow-two" />
    <section className="auth-form-side">
      <div className="auth-mobile-brand"><span className="auth-brand-mark">M</span><b>MarketPulse</b></div>
      <div className="auth-form-card forgot-password-card">
        <div className="auth-form-heading">
          <span className="auth-form-icon">⌁</span>
          <span className="auth-overline">ACCOUNT RECOVERY</span>
          <h2>Forgot your<br/><em>password?</em></h2>
          <p>{step === "email" ? "Enter the email address linked to your MarketPulse account. We’ll send you a 6-digit verification code." : "Enter the 6-digit code sent to your email and choose a new password."}</p>
        </div>
        {message && <div className="auth-success" role="status">{message}</div>}
        {step === "email" ? <form className="auth-form" onSubmit={requestCode}>
          <label>Registered email address<span className="auth-input-wrap"><span>✉</span><input type="email" autoComplete="email" placeholder="you@company.com" required value={email} onChange={e=>setEmail(e.target.value)}/></span></label>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Sending code..." : <>Send 6-digit code <span>→</span></>}</button>
        </form> : <form className="auth-form" onSubmit={resetPassword}>
          <label>Email address<span className="auth-input-wrap"><span>✉</span><input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></span></label>
          <label>6-digit verification code<span className="auth-input-wrap"><span>▦</span><input type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="Enter 6-digit code" pattern="[0-9]{6}" maxLength={6} minLength={6} required value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))}/></span></label>
          <label>New password<span className="auth-input-wrap"><span>▣</span><input type="password" autoComplete="new-password" placeholder="At least 8 characters" minLength={8} maxLength={72} required value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></span></label>
          <small className="forgot-password-hint">The verification code expires in 10 minutes. Maximum 5 attempts.</small>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={busy || code.length!==6 || newPassword.length<8}>{busy ? "Updating password..." : <>Verify code &amp; change password <span>→</span></>}</button>
          <button className="forgot-resend" type="button" disabled={busy} onClick={()=>{setStep("email");setCode("");setNewPassword("");setMessage("");setError("");}}>Send a new code</button>
        </form>}
        <p className="auth-switch"><Link to="/login">← Back to sign in</Link></p>
        <div className="auth-security"><span>▣</span> Password reset is protected by a time-limited verification code.</div>
      </div>
    </section>
  </main>;
}
