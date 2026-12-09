import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { archiveCampaign, fetchCampaign, fetchCampaignAudience, fetchCampaignPerformance, refreshCampaignAudience } from "../services/campaignService.js";
export default function CampaignDetailsPage() {
 const { user } = useAuth();
 const canManage = user?.role === "Marketing Manager";
 const navigate = useNavigate();
 const { campaignId } = useParams(), [campaign, setCampaign] = useState(null), [audience, setAudience] = useState([]), [performance, setPerformance] = useState(null), [loading, setLoading] = useState(true), [refreshing, setRefreshing] = useState(false), [error, setError] = useState(""), [message, setMessage] = useState("");
 const load = useCallback(async () => { setLoading(true); setError(""); try { const [c, a, p] = await Promise.all([fetchCampaign(campaignId), fetchCampaignAudience(campaignId, { page: 1, limit: 100 }), fetchCampaignPerformance(campaignId)]); setCampaign(c); setAudience(a.memberships); setPerformance(p); } catch (e) { setError(e.response?.data?.message || "Unable to load campaign details."); } finally { setLoading(false); } }, [campaignId]);
 useEffect(() => { load(); }, [load]);
 async function archive() { if (!window.confirm("Archive this campaign? Membership history will be retained.")) return; try { await archiveCampaign(campaignId); navigate("/campaigns"); } catch (e) { setError(e.response?.data?.message || "Unable to archive campaign."); } }
 async function refresh() { setRefreshing(true); setError(""); try { const r = await refreshCampaignAudience(campaignId); setMessage(`Audience refreshed. ${r.audienceCount} eligible companies selected.`); await load(); } catch (e) { setError(e.response?.data?.message || "Unable to refresh audience."); } finally { setRefreshing(false); } }
 if (loading) return <main className="container">Loading campaign…</main>;
 if (error && !campaign) return <main className="container"><p className="error">{error}</p><Link to="/campaigns">Back to campaigns</Link></main>;
 if (!campaign) return null;
 return <main className="container wide-container"><p><Link to="/campaigns">← Campaigns</Link></p><div className="page-heading"><div><p className="eyebrow">CAMPAIGN DETAILS · {campaign.status.toUpperCase()}</p><h1>{campaign.name}</h1><p className="intro">{campaign.description || "No description provided."}</p></div>{canManage && <div className="form-actions"><Link className="primary-link" to={`/campaigns/${campaignId}/edit`}>Edit campaign</Link><button className="secondary-button" disabled={refreshing || ["Completed","Archived"].includes(campaign.status)} onClick={refresh}>{refreshing ? "Refreshing…" : "Refresh audience"}</button><button className="danger-button" disabled={campaign.status === "Archived"} onClick={archive}>Archive</button></div>}</div>
 {message && <p className="success" role="status">{message}</p>}{error && <p className="error" role="alert">{error}</p>}
 <section className="details-grid">{[["Eligible companies",performance?.targetedCompanies],["Targeted contacts",performance?.targetedContacts],["Campaign enquiries",performance?.enquiries],["Converted leads",performance?.convertedLeads],["Conversion rate",`${performance?.conversionRate ?? 0}%`],["Simulated-signal companies",performance?.simulatedIntentAudienceCount ?? 0],["Minimum intent",campaign.targetCriteria.minIntentScore]].map(([label,value]) => <article className="detail-card" key={label}><small>{label}</small><strong>{value ?? "—"}</strong></article>)}</section>
 <section className="activity-panel"><div className="section-heading"><div><h2>Target audience</h2><p className="note">Companies currently matching saved criteria. Membership is maintained in CampaignAccounts.</p></div><strong>{audience.length} shown</strong></div>
 {!audience.length ? <p className="empty-state">No companies currently match these criteria.</p> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Company</th><th>Industry</th><th>Location</th><th>Size</th><th>Intent score snapshot</th><th>Current intent</th><th>Score source</th></tr></thead><tbody>{audience.map(m => <tr key={m._id}><td>{m.company?.name}</td><td>{m.company?.industry || "—"}</td><td>{m.company?.location || "—"}</td><td>{m.company?.companySize}</td><td>{m.selectedIntentScore}</td><td>{m.company?.intentScore}</td><td>{m.includesSimulatedIntentSignals ? "Includes simulated signals" : "No simulated signals flagged"}</td></tr>)}</tbody></table></div>}</section>
 <p className="note">{performance?.attributionDefinition}</p><p className="note"><strong>Performance data note:</strong> {performance?.resultsLabel}</p>
 </main>;
}
