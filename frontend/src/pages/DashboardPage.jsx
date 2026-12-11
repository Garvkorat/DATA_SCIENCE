import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "../context/AuthContext.jsx";
import { getDashboardAnalytics } from "../services/analyticsService.js";

const dateInput = date => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const today = new Date();
const initialEnd = dateInput(today);
const initialStart = dateInput(new Date(today.getTime() - 29 * 86400000));
const greeting = () => { const hour = new Date().getHours(); return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"; };
const money = value => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);
const number = value => new Intl.NumberFormat("en-IN").format(value || 0);
const palette = ["#65d6c4", "#8aa8ff", "#e3a84d", "#c18cff", "#ff8f9b", "#80c7ff", "#a6d58b"];

function MetricCard({ label, value, detail }) {
  return <article className="analytics-kpi"><span>{label}</span><strong>{value === null ? "Not available" : value}</strong><small>{detail}</small></article>;
}
function ChartPanel({ title, description, children, empty }) {
  return <section className="analytics-chart-panel"><div className="analytics-chart-heading"><h2>{title}</h2><p>{description}</p></div>{empty ? <div className="empty-state">No records for this date range.</div> : children}</section>;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);
  const [state, setState] = useState({ loading: true, data: null, error: "", lastUpdated: null });
  const load = useCallback(async () => {
    setState(previous => ({ ...previous, loading: true, error: "" }));
    try {
      const data = await getDashboardAnalytics({ startDate, endDate });
      setState({ loading: false, data, error: "", lastUpdated: new Date() });
    } catch (error) {
      setState({ loading: false, data: null, error: error.response?.data?.message || "Unable to load dashboard analytics. Please try again." });
    }
  }, [startDate, endDate]);
  useEffect(() => { load(); }, [load]);
  const data = state.data, metrics = data?.metrics;
  const stages = data?.charts?.leadStages || [], monthly = data?.charts?.leadsByMonth || [], intent = data?.charts?.intentDistribution || [];
  const industries = data?.charts?.companiesByIndustry || [];
  const campaigns = data?.charts?.campaignPerformance || [];
  const highIntent = data?.charts?.highIntentCompanies || [];
  const representatives = data?.charts?.salesRepresentativePerformance || [];
  const stageHasData = useMemo(() => stages.length > 0, [stages]);
  const monthlyHasData = useMemo(() => monthly.length > 0, [monthly]);
  const intentHasData = useMemo(() => intent.length > 0, [intent]);
  const industryHasData = useMemo(() => industries.length > 0, [industries]);
  const campaignHasData = useMemo(() => campaigns.length > 0, [campaigns]);
  const highIntentHasData = useMemo(() => highIntent.length > 0, [highIntent]);
  const representativeHasData = useMemo(() => representatives.length > 0, [representatives]);

  return <main className="wide-container">
    <header className="page-heading analytics-page-heading">
      <div><p className="eyebrow">MARKETPULSE WORKSPACE</p><h1>{greeting()}, {user.name.split(" ")[0]} <span className="dashboard-wave">✦</span></h1><p className="intro">Here’s your business pulse. Track performance, spot opportunities, and keep your team moving.</p><small>Signed in as {user.role}{state.lastUpdated ? ` · Updated ${state.lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}</small></div><button className="dashboard-refresh" onClick={load} disabled={state.loading}><span className={state.loading ? "dashboard-refresh-icon is-spinning" : "dashboard-refresh-icon"}>↻</span>{state.loading ? "Refreshing…" : "Refresh data"}</button>
    </header>

    <section className="analytics-filter-panel" aria-label="Dashboard date range">
      <div><h2>Performance overview</h2><p>Choose a period to explore your workspace activity.</p><div className="dashboard-presets"><button type="button" onClick={() => { setStartDate(dateInput(new Date(Date.now() - 6 * 86400000))); setEndDate(initialEnd); }}>7 days</button><button type="button" onClick={() => { setStartDate(dateInput(new Date(Date.now() - 29 * 86400000))); setEndDate(initialEnd); }}>30 days</button><button type="button" onClick={() => { setStartDate(dateInput(new Date(Date.now() - 89 * 86400000))); setEndDate(initialEnd); }}>90 days</button></div></div>
      <label>From<input type="date" value={startDate} max={endDate} onChange={event => setStartDate(event.target.value)}/></label>
      <label>To<input type="date" value={endDate} min={startDate} max={initialEnd} onChange={event => setEndDate(event.target.value)}/></label>
      <button onClick={load} disabled={state.loading || !startDate || !endDate}>Apply filter</button>
    </section>

    {state.loading && <section className="analytics-state" role="status">Loading dashboard metrics…</section>}
    {!state.loading && state.error && <section className="analytics-state analytics-error" role="alert"><p>{state.error}</p><button onClick={load}>Retry</button></section>}

    {!state.loading && data && <>
      <p className="analytics-range-note">Showing {new Date(data.range.startDate).toLocaleDateString()} – {new Date(data.range.endDate).toLocaleDateString()}. Metrics are limited to records your role can access.</p>
      <section className="analytics-kpi-grid" aria-label="Key performance indicators">
        <MetricCard label="Total companies" value={number(metrics.totalCompanies)} detail="Non-archived companies created in range"/>
        <MetricCard label="Total contacts" value={metrics.totalContacts === null ? null : number(metrics.totalContacts)} detail="Visible contacts created in range"/>
        <MetricCard label="Total leads" value={metrics.totalLeads === null ? null : number(metrics.totalLeads)} detail="Visible leads created in range"/>
        <MetricCard label="High-intent accounts" value={number(metrics.highIntentAccounts)} detail="Verified intent score ≥ 70"/>
        <MetricCard label="Active campaigns" value={metrics.activeCampaigns === null ? null : number(metrics.activeCampaigns)} detail="Active campaign schedule overlaps range"/>
        <MetricCard label="Converted leads" value={metrics.convertedLeads === null ? null : number(metrics.convertedLeads)} detail="Current status is Converted"/>
        <MetricCard label="Conversion rate" value={metrics.conversionRate === null ? null : metrics.conversionRate + "%"} detail="Converted ÷ (Converted + Lost)"/>
        <MetricCard label="Estimated open pipeline" value={metrics.estimatedOpenPipeline === null ? null : money(metrics.estimatedOpenPipeline)} detail="Current open lead value; known estimates only"/>
      </section>

      {user.role === "Marketing Manager" && <p className="analytics-notice">Contacts, leads, conversion and pipeline metrics are unavailable because this role cannot access CRM sales records.</p>}
      {["Sales Manager", "Sales Representative"].includes(user.role) && <p className="analytics-notice">Campaign totals are unavailable because campaign access is limited to Admin and Marketing Manager roles.</p>}

      <section className="analytics-chart-grid">
        {data.visibility.contactsAndLeads && <>
          <ChartPanel title="Lead pipeline by stage" description="Visible leads created in the selected period." empty={!stageHasData}>
            <div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={stages}><CartesianGrid strokeDasharray="3 3" stroke="#33445d"/><XAxis dataKey="stage" stroke="#9aabc2"/><YAxis allowDecimals={false} stroke="#9aabc2"/><Tooltip contentStyle={{ background: "#172438", border: "1px solid #52647d", borderRadius: 8 }}/><Bar dataKey="count" name="Leads" radius={[6,6,0,0]}>{stages.map((entry,index)=><Cell key={entry.stage} fill={palette[index%palette.length]}/>)}</Bar></BarChart></ResponsiveContainer></div>
          </ChartPanel>
          <ChartPanel title="Lead creation trend" description="Number of leads created per month." empty={!monthlyHasData}>
            <div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={monthly}><CartesianGrid strokeDasharray="3 3" stroke="#33445d"/><XAxis dataKey="month" stroke="#9aabc2"/><YAxis allowDecimals={false} stroke="#9aabc2"/><Tooltip contentStyle={{ background: "#172438", border: "1px solid #52647d", borderRadius: 8 }}/><Line type="monotone" dataKey="leads" name="Leads" stroke="#65d6c4" strokeWidth={3} dot={{ r: 4 }}/></LineChart></ResponsiveContainer></div>
          </ChartPanel>
        </>}
        <ChartPanel title="Company intent categories" description="Persisted intent category distribution for companies created in the selected period." empty={!intentHasData}>
          <div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={intent} dataKey="companies" nameKey="category" cx="50%" cy="50%" outerRadius={100} label>{intent.map((entry,index)=><Cell key={entry.category} fill={palette[index%palette.length]}/>)}</Pie><Tooltip contentStyle={{ background: "#172438", border: "1px solid #52647d", borderRadius: 8 }}/><Legend/></PieChart></ResponsiveContainer></div>
        </ChartPanel>
        <ChartPanel title="Companies by industry" description="Top industries among visible companies created in the selected period." empty={!industryHasData}>
          <div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={industries} layout="vertical"><CartesianGrid strokeDasharray="3 3" stroke="#33445d"/><XAxis type="number" allowDecimals={false} stroke="#9aabc2"/><YAxis type="category" dataKey="industry" width={110} stroke="#9aabc2"/><Tooltip contentStyle={{ background: "#172438", border: "1px solid #52647d", borderRadius: 8 }}/><Bar dataKey="companies" name="Companies" fill="#8aa8ff" radius={[0,6,6,0]}/></BarChart></ResponsiveContainer></div>
        </ChartPanel>
        {data.visibility.campaigns && <ChartPanel title="Campaign performance" description="Active audience size and converted leads for campaigns overlapping the selected period." empty={!campaignHasData}>
          <div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={campaigns}><CartesianGrid strokeDasharray="3 3" stroke="#33445d"/><XAxis dataKey="campaign" stroke="#9aabc2"/><YAxis allowDecimals={false} stroke="#9aabc2"/><Tooltip contentStyle={{ background: "#172438", border: "1px solid #52647d", borderRadius: 8 }}/><Legend/><Bar dataKey="targetCompanies" name="Target companies" fill="#65d6c4" radius={[5,5,0,0]}/><Bar dataKey="convertedLeads" name="Converted leads" fill="#e3a84d" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div>
        </ChartPanel>}
        <ChartPanel title="High-intent companies" description="Top visible accounts by verified buying-intent score; simulated activity is excluded." empty={!highIntentHasData}>
          <div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={highIntent} layout="vertical"><CartesianGrid strokeDasharray="3 3" stroke="#33445d"/><XAxis type="number" domain={[0,100]} stroke="#9aabc2"/><YAxis type="category" dataKey="company" width={130} stroke="#9aabc2"/><Tooltip contentStyle={{ background: "#172438", border: "1px solid #52647d", borderRadius: 8 }}/><Bar dataKey="verifiedScore" name="Verified intent score" fill="#c18cff" radius={[0,6,6,0]}/></BarChart></ResponsiveContainer></div>
        </ChartPanel>
        {data.visibility.contactsAndLeads && <ChartPanel title="Sales representative performance" description="Lead volume and conversions for representatives visible to your role." empty={!representativeHasData}>
          <div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={representatives}><CartesianGrid strokeDasharray="3 3" stroke="#33445d"/><XAxis dataKey="representative" stroke="#9aabc2"/><YAxis allowDecimals={false} stroke="#9aabc2"/><Tooltip contentStyle={{ background: "#172438", border: "1px solid #52647d", borderRadius: 8 }}/><Legend/><Bar dataKey="totalLeads" name="Total leads" fill="#8aa8ff" radius={[5,5,0,0]}/><Bar dataKey="convertedLeads" name="Converted leads" fill="#65d6c4" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div>
        </ChartPanel>}
      </section>
      <section className="analytics-definition-panel"><h2>How these metrics are calculated</h2><ul>
        <li><strong>High intent:</strong> persisted verified activity score of 70 or more. Simulated activity points are excluded.</li>
        <li><strong>Conversion rate:</strong> Converted ÷ (Converted + Lost) × 100. Leads still open are not in the denominator.</li>
        <li><strong>Open pipeline:</strong> sum of estimated values for all currently open, visible leads. Leads without an estimate contribute zero.</li>
        <li><strong>Date filter:</strong> applies to company, contact and lead creation dates. Pipeline is a current snapshot; active campaigns are matched by schedule overlap.</li>
      </ul></section>
    </>}

    {!state.loading && !state.error && data && metrics.totalCompanies === 0 && (metrics.totalLeads === null || metrics.totalLeads === 0) && (metrics.totalContacts === null || metrics.totalContacts === 0) && <section className="empty-state">No dashboard records were found for this date range. Try a wider date range or add company and CRM records.</section>}

    <nav className="dashboard-links" aria-label="MarketPulse modules">
      <Link to="/companies">Company accounts</Link>
      {["Admin","Sales Manager","Sales Representative"].includes(user.role) && <><Link to="/contacts">Contacts</Link><Link to="/leads">Leads</Link><Link to="/activities">Website activity</Link><Link to="/tasks">Tasks</Link></>}
      {["Admin","Marketing Manager"].includes(user.role) && <Link to="/campaigns">Campaigns</Link>}
      <Link to="/demo">Demo website</Link><Link to="/profile">Profile</Link>
      {user.role === "Admin" && <Link to="/admin/users">Manage users</Link>}
    </nav>
  </main>;
}
