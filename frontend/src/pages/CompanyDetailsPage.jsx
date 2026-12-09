import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { fetchCompany } from "../services/companyService.js";
import ActivityTimeline from "../components/companies/ActivityTimeline.jsx";

export default function CompanyDetailsPage() {
 const { companyId } = useParams(), location = useLocation(), { user } = useAuth();
 const [company, setCompany] = useState(null), [loading, setLoading] = useState(true), [error, setError] = useState("");
 const canManage = ["Admin", "Sales Manager", "Sales Representative"].includes(user?.role);
 useEffect(() => {
  let active = true;
  fetchCompany(companyId).then(data => { if (active) setCompany(data); }).catch(err => { if (active) setError(err.response?.data?.message || "Unable to load company."); }).finally(() => { if (active) setLoading(false); });
  return () => { active = false; };
 }, [companyId]);
 if (loading) return <main className="container">Loading company…</main>;
 if (error || !company) return <main className="container"><p className="error" role="alert">{error || "Company not found."}</p><Link to="/companies">Back to companies</Link></main>;
 return <main className="container wide-container">
  <p><Link to="/companies">← Back to companies</Link></p>
  {location.state?.message && <p className="success" role="status">{location.state.message}</p>}
  <div className="page-heading"><div><p className="eyebrow">COMPANY ACCOUNT</p><h1>{company.name}</h1><p className="intro">{company.website || "No website added"} · {company.industry || "Industry not set"}</p></div>{canManage && !company.isArchived && <Link className="primary-link" to={`/companies/${company._id}/edit`}>Edit company</Link>}</div>
  <section className="details-grid">{[
   ["Location", company.location || "—"], ["Employees", company.employeeCount ?? "—"], ["Annual revenue", company.annualRevenue ?? "—"], ["Company size", company.companySize], ["Account status", company.accountStatus], ["Intent score", `${company.intentScore}/100`], ["Owner", company.ownerUser?.name || "Unassigned"], ["Team", company.teamId ? "Assigned team" : "No team"]
  ].map(([label, value]) => <article className="detail-card" key={label}><small>{label}</small><strong>{value}</strong></article>)}</section>
  {company.isArchived && <p className="note">This company is archived.</p>}
  <ActivityTimeline companyId={company._id} />
 </main>;
}
