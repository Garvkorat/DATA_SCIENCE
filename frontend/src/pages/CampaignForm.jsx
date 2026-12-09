import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createCampaign, fetchCampaign, updateCampaign } from "../services/campaignService.js";
const today = new Date().toISOString().slice(0, 10);
const initial = { name: "", description: "", industry: "", location: "", minIntentScore: 60, companySizes: ["Medium", "Large"], accountStatuses: ["Prospect", "Active"], startsAt: today, endsAt: today, status: "Draft" };
export default function CampaignForm() {
 const { campaignId } = useParams(), navigate = useNavigate(), editing = Boolean(campaignId);
 const [form, setForm] = useState(initial), [loading, setLoading] = useState(editing), [saving, setSaving] = useState(false), [error, setError] = useState("");
 useEffect(() => { if (!editing) return; fetchCampaign(campaignId).then(c => setForm({ name: c.name, description: c.description || "", industry: c.targetCriteria.industry || "", location: c.targetCriteria.location || "", minIntentScore: c.targetCriteria.minIntentScore, companySizes: c.targetCriteria.companySizes || [], accountStatuses: c.targetCriteria.accountStatuses || [], startsAt: c.startsAt.slice(0, 10), endsAt: c.endsAt.slice(0, 10), status: c.status })).catch(e => setError(e.response?.data?.message || "Unable to load campaign.")).finally(() => setLoading(false)); }, [campaignId, editing]);
 function set(key, value) { setForm(current => ({ ...current, [key]: value })); }
 function toggle(key, value) { setForm(current => ({ ...current, [key]: current[key].includes(value) ? current[key].filter(x => x !== value) : [...current[key], value] })); }
 async function submit(e) { e.preventDefault(); setSaving(true); setError(""); try { const payload = { name: form.name, description: form.description, targetCriteria: { industry: form.industry, location: form.location, minIntentScore: Number(form.minIntentScore), companySizes: form.companySizes, accountStatuses: form.accountStatuses }, startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt + "T23:59:59").toISOString(), ...(editing ? { status: form.status } : {}) }; const result = editing ? await updateCampaign(campaignId, payload) : await createCampaign(payload); navigate(`/campaigns/${editing ? campaignId : result.campaign._id}`); } catch (e) { setError(e.response?.data?.message || "Unable to save campaign."); } finally { setSaving(false); } }
 if (loading) return <main className="container">Loading campaign…</main>;
 return <main className="container wide-container form-page"><p><Link to="/campaigns">← Campaigns</Link></p><p className="eyebrow">CAMPAIGN SETUP</p><h1>{editing ? "Edit campaign" : "Create campaign"}</h1><p className="intro">The backend selects companies that match these criteria. Browser-selected company IDs are never accepted.</p>
 {error && <p className="error" role="alert">{error}</p>}<form className="company-form campaign-form" onSubmit={submit}>
 <label>Campaign name<input required minLength="3" maxLength="120" value={form.name} onChange={e => set("name", e.target.value)} /></label>
 <label>Description<textarea maxLength="2000" value={form.description} onChange={e => set("description", e.target.value)} /></label>
 <label>Target industry<input maxLength="80" placeholder="Jewellery (leave blank for all)" value={form.industry} onChange={e => set("industry", e.target.value)} /></label>
 <label>Target location<input maxLength="120" placeholder="India (leave blank for all)" value={form.location} onChange={e => set("location", e.target.value)} /></label>
 <label>Minimum intent score (0–100)<input type="number" min="0" max="100" required value={form.minIntentScore} onChange={e => set("minIntentScore", e.target.value)} /></label>
 <label>Start date<input type="date" required value={form.startsAt} onChange={e => set("startsAt", e.target.value)} /></label>
 <label>End date<input type="date" min={form.startsAt} required value={form.endsAt} onChange={e => set("endsAt", e.target.value)} /></label>
 <fieldset><legend>Company size</legend>{["Startup","Small","Medium","Large","Enterprise"].map(v => <label className="inline-check" key={v}><input type="checkbox" checked={form.companySizes.includes(v)} onChange={() => toggle("companySizes", v)} />{v}</label>)}</fieldset>
 <fieldset><legend>Account status</legend>{["Prospect","Active","Customer","Inactive","Churned"].map(v => <label className="inline-check" key={v}><input type="checkbox" checked={form.accountStatuses.includes(v)} onChange={() => toggle("accountStatuses", v)} />{v}</label>)}</fieldset>
 {editing && <label>Campaign status<select value={form.status} onChange={e => set("status", e.target.value)}>{["Draft","Scheduled","Active","Completed","Archived"].map(v => <option key={v}>{v}</option>)}</select></label>}
 <div className="form-actions"><button disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Create and select audience"}</button><Link className="primary-link secondary-button" to="/campaigns">Cancel</Link></div>
 </form></main>;
}
