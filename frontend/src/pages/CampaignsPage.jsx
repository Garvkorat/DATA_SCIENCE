import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCampaigns } from "../services/campaignService.js";
import { useAuth } from "../context/AuthContext.jsx";
export default function CampaignsPage() {
 const { user } = useAuth();
 const [result, setResult] = useState({ campaigns: [], pagination: null }), [loading, setLoading] = useState(true), [error, setError] = useState("");
 const load = useCallback(async () => { setLoading(true); setError(""); try { setResult(await fetchCampaigns({ page: 1, limit: 50 })); } catch (e) { setError(e.response?.data?.message || "Unable to load campaigns."); } finally { setLoading(false); } }, []);
 useEffect(() => { load(); }, [load]);
 return <main className="container wide-container"><div className="page-heading"><div><p className="eyebrow">MARKETPULSE · MARKETING</p><h1>Campaigns</h1><p className="intro">Build an audience from saved company data and buying intent.</p></div>{user?.role === "Marketing Manager" && <Link className="primary-link" to="/campaigns/new">+ Create campaign</Link>}</div>
 {error && <p className="error" role="alert">{error}</p>}{loading ? <section className="status-card">Loading campaigns…</section> : !result.campaigns.length ? <p className="empty-state">No campaigns yet. Create your first target audience.</p> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Campaign</th><th>Status</th><th>Dates</th><th>Target companies</th><th>Actions</th></tr></thead><tbody>{result.campaigns.map(c => <tr key={c._id}><td><strong>{c.name}</strong><small>{c.targetCriteria?.industry || "All industries"} · Min intent {c.targetCriteria?.minIntentScore ?? 0}</small></td><td>{c.status}</td><td>{new Date(c.startsAt).toLocaleDateString()} – {new Date(c.endsAt).toLocaleDateString()}</td><td>{c.audienceCount}</td><td><Link to={`/campaigns/${c._id}`}>View details</Link></td></tr>)}</tbody></table></div>}</main>;
}
