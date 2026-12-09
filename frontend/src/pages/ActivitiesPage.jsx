import { Link } from "react-router-dom";
import ActivityHistory from "../components/activities/ActivityHistory.jsx";

export default function ActivitiesPage() {
 return <main className="container wide-container">
  <p><Link to="/dashboard">← Back to dashboard</Link></p>
  <div className="page-heading"><div><p className="eyebrow">MARKETPULSE ENGAGEMENT</p><h1>Website activity</h1><p className="intro">Review website events recorded by the demo tracker. Points shown are assigned by the backend event map.</p></div><Link className="primary-link" to="/demo">Open demo website</Link></div>
  <ActivityHistory />
 </main>;
}
