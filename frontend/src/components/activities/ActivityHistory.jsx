import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchActivities } from "../../services/activityService.js";

const labels = {
 homepage_visit: "Homepage visit",
 product_page_visit: "Product page visit",
 pricing_page_visit: "Pricing page visit",
 brochure_download: "Brochure download",
 contact_form_submission: "Contact form submission",
 repeated_visit: "Repeated website visit"
};

export default function ActivityHistory({ companyId = "", compact = false }) {
 const [result, setResult] = useState({ activities: [], pagination: null });
 const [loading, setLoading] = useState(true);
 const [error, setError] = useState("");

 useEffect(() => {
  let active = true;
  setLoading(true);
  fetchActivities({ ...(companyId ? { companyId } : {}), limit: compact ? 5 : 50 })
   .then(data => { if (active) setResult(data); })
   .catch(err => { if (active) setError(err.response?.data?.message || "Unable to load activity history."); })
   .finally(() => { if (active) setLoading(false); });
  return () => { active = false; };
 }, [companyId, compact]);

 if (loading) return <section className="status-card"><h2>Website activity</h2><p>Loading activity history…</p></section>;
 if (error) return <section className="status-card"><h2>Website activity</h2><p className="error" role="alert">{error}</p></section>;
 if (!result.activities.length) return <section className="status-card"><h2>Website activity</h2><p className="note">No website activity has been recorded yet. Open the demo website and generate a test event.</p></section>;

 return <section className="activity-panel">
  <div className="section-heading"><div><h2>Website activity</h2><p className="note">Events from the demonstration website. Company links are simulated when shown.</p></div></div>
  <div className="table-scroll"><table className="data-table activity-table">
   <thead><tr><th>Activity</th><th>Company association</th><th>Page</th><th>Points</th><th>Recorded</th></tr></thead>
   <tbody>{result.activities.map(item => <tr key={item._id}>
    <td>{labels[item.eventType] || item.eventType}</td>
    <td>{item.companyName}{item.associationType === "simulated" && <small>Simulated association</small>}</td>
    <td>{item.page}</td><td>+{item.points}</td><td>{new Date(item.createdAt).toLocaleString()}</td>
   </tr>)}</tbody>
  </table></div>
  {compact && result.pagination?.total > result.activities.length && <p className="note">Showing the latest {result.activities.length} of {result.pagination.total} events. <Link to="/activities">View all activity</Link></p>}
 </section>;
}
