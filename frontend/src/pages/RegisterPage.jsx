import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import AuthLayout, { PasswordField } from "../components/auth/AuthLayout.jsx";

export default function RegisterPage() {
 const { register } = useAuth();
 const navigate = useNavigate();
 const [form, setForm] = useState({ name: "", email: "", password: "" });
 const [error, setError] = useState("");
 const [busy, setBusy] = useState(false);

 async function submit(event) {
  event.preventDefault();
  setError("");
  setBusy(true);
  try {
   await register(form);
   navigate("/login", { replace: true, state: { message: "Account created. Please sign in." } });
  } catch (e) {
   setError(e.response?.data?.message || "Unable to register.");
  } finally {
   setBusy(false);
  }
 }

 return (
  <AuthLayout
   title="Create account"
   subtitle="Public sign-up, when enabled, creates a Sales Representative account only."
   footer={
    <p>
     Already have an account? <Link to="/login">Back to sign in</Link>
    </p>
   }
  >
   <form onSubmit={submit}>
    <label>
     Name
     <input
      required
      minLength="2"
      maxLength="80"
      placeholder="Your full name"
      value={form.name}
      onChange={e => setForm({ ...form, name: e.target.value })}
     />
    </label>
    <label>
     Email
     <input
      type="email"
      required
      autoComplete="email"
      placeholder="you@company.com"
      value={form.email}
      onChange={e => setForm({ ...form, email: e.target.value })}
     />
    </label>
    <PasswordField
     required
     minLength="12"
     maxLength="72"
     autoComplete="new-password"
     placeholder="At least 12 characters"
     hint="Use at least 12 characters."
     value={form.password}
     onChange={e => setForm({ ...form, password: e.target.value })}
    />
    {error && <p className="error" role="alert">{error}</p>}
    <button type="submit" disabled={busy}>
     {busy ? "Creating..." : "Create account"}
    </button>
   </form>
  </AuthLayout>
 );
}
