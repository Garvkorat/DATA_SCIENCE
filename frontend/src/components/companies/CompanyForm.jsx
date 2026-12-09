import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createCompany, fetchAssignableOwners, fetchCompany, updateCompany } from "../../services/companyService.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { ACCOUNT_STATUSES, COMPANY_SIZES } from "../../constants/companyOptions.js";

const blank = { name: "", website: "", industry: "", location: "", employeeCount: "", annualRevenue: "", companySize: "Startup", accountStatus: "Prospect", ownerUserId: "" };
export default function CompanyForm() {
 const { companyId } = useParams(), navigate = useNavigate(), editing = Boolean(companyId), { user } = useAuth();
 const [form, setForm] = useState(blank), [loading, setLoading] = useState(editing), [busy, setBusy] = useState(false), [error, setError] = useState(""), [message, setMessage] = useState(""), [owners, setOwners] = useState([]), [ownersError, setOwnersError] = useState("");
 useEffect(() => {
  if (!["Admin", "Sales Manager"].includes(user?.role)) return;
  let active = true;
  fetchAssignableOwners().then(data => { if (active) setOwners(data); }).catch(err => { if (active) setOwnersError(err.response?.data?.message || "Unable to load team members."); });
  return () => { active = false; };
 }, [user?.role]);
 useEffect(() => {
  if (!editing) return;
  let active = true;
  fetchCompany(companyId).then(company => {
   if (active) setForm({ name: company.name || "", website: company.website || "", industry: company.industry || "", location: company.location || "", employeeCount: company.employeeCount ?? "", annualRevenue: company.annualRevenue ?? "", companySize: company.companySize, accountStatus: company.accountStatus });
  }).catch(err => { if (active) setError(err.response?.data?.message || "Unable to load company."); }).finally(() => { if (active) setLoading(false); });
  return () => { active = false; };
 }, [companyId, editing]);
 const change = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));
 async function submit(event) {
  event.preventDefault(); setBusy(true); setError(""); setMessage("");
  const payload = { ...form, employeeCount: form.employeeCount === "" ? null : Number(form.employeeCount), annualRevenue: form.annualRevenue === "" ? null : Number(form.annualRevenue) };
  if (!payload.ownerUserId) delete payload.ownerUserId;
  try {
   const saved = editing ? await updateCompany(companyId, payload) : await createCompany(payload);
   setMessage(editing ? "Company updated successfully." : "Company created successfully.");
   navigate(`/companies/${saved._id}`, { replace: true, state: { message: editing ? "Company updated successfully." : "Company created successfully." } });
  } catch (err) { setError(err.response?.data?.message || "Unable to save company. Please try again."); }
  finally { setBusy(false); }
 }
 if (loading) return <main className="container"><p>Loading company details…</p></main>;
 if (editing && error) return <main className="container"><p className="error" role="alert">{error}</p><button type="button" onClick={() => navigate("/companies")}>Back to companies</button></main>;
 return <main className="container form-page"><p className="eyebrow">COMPANY ACCOUNT</p><h1>{editing ? "Edit company" : "Create company"}</h1><p className="note">Intent score and ownership are managed by trusted backend rules.</p>
  {error && <p className="error" role="alert">{error}</p>}{message && <p className="success" role="status">{message}</p>}
  <form className="company-form" onSubmit={submit}>
   <label>Company name *<input name="name" required minLength="2" maxLength="160" value={form.name} onChange={change} /></label>
   <label>Website<input name="website" maxLength="253" placeholder="https://example.com" value={form.website} onChange={change} /></label>
   <label>Industry<input name="industry" maxLength="80" placeholder="e.g. Jewellery" value={form.industry} onChange={change} /></label>
   <label>Location<input name="location" maxLength="120" placeholder="City, Country" value={form.location} onChange={change} /></label>
   <label>Employee count<input name="employeeCount" type="number" min="0" step="1" value={form.employeeCount} onChange={change} /></label>
   <label>Annual revenue (numeric estimate)<input name="annualRevenue" type="number" min="0" step="0.01" value={form.annualRevenue} onChange={change} /></label>
   <label>Company size<select name="companySize" value={form.companySize} onChange={change}>{COMPANY_SIZES.map(value => <option key={value}>{value}</option>)}</select></label>
   <label>Account status<select name="accountStatus" value={form.accountStatus} onChange={change}>{ACCOUNT_STATUSES.map(value => <option key={value}>{value}</option>)}</select></label>
   {["Admin", "Sales Manager"].includes(user?.role) && <label>Assign owner<select name="ownerUserId" value={form.ownerUserId} onChange={change}><option value="">{editing ? "Keep current owner" : "Assign to me"}</option>{owners.map(owner => <option key={owner._id} value={owner._id}>{owner.name} ({owner.email})</option>)}</select>{ownersError && <small className="error">{ownersError}</small>}</label>}
   <div className="form-actions"><button disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Create company"}</button><button type="button" className="secondary-button" disabled={busy} onClick={() => navigate(-1)}>Cancel</button></div>
  </form>
 </main>;
}
