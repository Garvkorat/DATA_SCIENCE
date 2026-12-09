import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { fetchCompany, recalculateCompanyIntentScore } from "../services/companyService.js";
import ActivityTimeline from "../components/companies/ActivityTimeline.jsx";

export default function CompanyDetailsPage() {
 const { companyId } = useParams(), location = useLocation(), { user } = useAuth();
 const [company, setCompany] = useState(null), [loading, setLoading] = useState(true), [error, setError] = useState(""), [scoreError, setScoreError] = useState(""), [recalculating, setRecalculating] = useState(false), [scoreMessage, setScoreMessage] = useState("");
 const canManage = ["Admin", "Sales Manager", "Sales Representative"].includes(user?.role);
 async function handleRecalculate() {
  setRecalculating(true); setScoreMessage(""); setScoreError("");
  try { await recalculateCompanyIntentScore(companyId); const refreshed = await fetchCompany(companyId); setCompany(refreshed); setScoreMessage("Buying-intent score recalculated from saved activities."); }
  catch (err) { setScoreError(err.response?.data?.message || "Unable to recalculate intent score."); }
  finally { setRecalculating(false); }
 }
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
   ["Location", company.location || "—"], ["Employees", company.employeeCount ?? "—"], ["Annual revenue", company.annualRevenue ?? "—"], ["Company size", company.companySize], ["Account status", company.accountStatus], ["Intent score", `${company.intentScore}/100 · ${company.intentCategory || "Low Intent"}`], ["Owner", company.ownerUser?.name || "Unassigned"], ["Team", company.teamId ? "Assigned team" : "No team"]
  ].map(([label, value]) => <article className="detail-card" key={label}><small>{label}</small><strong>{value}</strong></article>)}</section>
  {company.isArchived && <p className="note">This company is archived.</p>}
  {scoreMessage && <p className="success" role="status">{scoreMessage}</p>}
  {scoreError && <p className="error" role="alert">{scoreError}</p>}
  {!company.isArchived && canManage && <section className="intent-card"><div><p className="eyebrow">BUYING INTENT</p><h2>{company.intentScore}/100 · {company.intentCategory || "Low Intent"}</h2><p className="note">Calculated from {company.intentScoreBreakdown?.totalActivities || 0} saved activities. Scores are capped at 100.</p></div><button className="secondary-button" onClick={handleRecalculate} disabled={recalculating}>{recalculating ? "Recalculating…" : "Recalculate score"}</button><div className="intent-breakdown">{Object.entries(company.intentScoreBreakdown?.activityPoints || {}).map(([event, points]) => <div key={event}><span>{event.replaceAll("_", " ")}</span><strong>{points} pts ({company.intentScoreBreakdown?.activityCounts?.[event] || 0})</strong></div>)}</div><small>Verified activity score: {company.intentScoreBreakdown?.verifiedScore || 0}/100. Simulated activity: {company.intentScoreBreakdown?.simulatedActivityCount || 0}. Simulated browser associations are not verified buyer identity.</small></section>}
  <ActivityTimeline companyId={company._id} />
 </main>;
}
