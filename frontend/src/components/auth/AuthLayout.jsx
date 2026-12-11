import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getApiHealth } from "../../services/apiClient.js";

const HIGHLIGHTS = [
 {
  id: "intent",
  label: "Intent Scoring",
  title: "Turn buyer signals into prioritized accounts",
  description: "Track website activity, separate verified and simulated demo signals, and classify accounts into Low, Medium, and High intent.",
  tags: ["0–100 Weighted Score", "High-Intent Alerts", "Activity Breakdown"]
 },
 {
  id: "pipeline",
  label: "Lead Funnel",
  title: "Enforce clean handoffs from prospect to close",
  description: "Manage company accounts, contacts, and sequential lead stages with role-scoped visibility for managers and sales reps.",
  tags: ["Role-Based Scope", "Stage History", "Follow-up Tasks"]
 },
 {
  id: "campaigns",
  label: "Campaigns & KPIs",
  title: "Align marketing audiences with sales outcomes",
  description: "Filter eligible accounts, attribute campaign leads transparently, and monitor conversion metrics across date windows.",
  tags: ["Audience Sync", "Conversion Metrics", "Live Notifications"]
 }
];

/**
 * Shared password input with accessible visibility toggle.
 */
export function PasswordField({ label = "Password", value, onChange, hint, ...inputProps }) {
 const [visible, setVisible] = useState(false);
 return (
  <label>
   {label}
   <div className="password-field">
    <input
     type={visible ? "text" : "password"}
     value={value}
     onChange={onChange}
     {...inputProps}
    />
    <button
     type="button"
     className="secondary-button password-toggle"
     aria-pressed={visible}
     aria-label={visible ? "Hide password" : "Show password"}
     onClick={() => setVisible(prev => !prev)}
    >
     {visible ? "Hide" : "Show"}
    </button>
   </div>
   {hint && <small>{hint}</small>}
  </label>
 );
}

/**
 * Shared dynamic authentication layout with animated background,
 * interactive platform highlights, and live API status indicator.
 */
export default function AuthLayout({ eyebrow = "MARKETPULSE", title, subtitle, children, footer }) {
 const [activeIndex, setActiveIndex] = useState(0);
 const [paused, setPaused] = useState(false);
 const [pointer, setPointer] = useState({ x: 50, y: 35 });
 const [apiState, setApiState] = useState({ status: "checking", label: "Checking API status..." });

 useEffect(() => {
  let active = true;
  getApiHealth()
   .then(res => {
    if (!active) return;
    const db = res?.data?.database || "unknown";
    setApiState({
     status: db === "connected" ? "online" : "degraded",
     label: db === "connected" ? "API & Database Online" : `API Online (DB: ${db})`
    });
   })
   .catch(() => {
    if (active) setApiState({ status: "offline", label: "API Offline" });
   });
  return () => {
   active = false;
  };
 }, []);

 useEffect(() => {
  if (paused) return undefined;
  const timer = setInterval(() => {
   setActiveIndex(prev => (prev + 1) % HIGHLIGHTS.length);
  }, 5000);
  return () => clearInterval(timer);
 }, [paused]);

 function handlePointerMove(event) {
  const rect = event.currentTarget.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = Math.round(((event.clientX - rect.left) / rect.width) * 100);
  const y = Math.round(((event.clientY - rect.top) / rect.height) * 100);
  setPointer({ x, y });
 }

 const activeHighlight = HIGHLIGHTS[activeIndex];

 return (
  <div
   className="auth-scene"
   style={{ "--mx": `${pointer.x}%`, "--my": `${pointer.y}%` }}
   onPointerMove={handlePointerMove}
  >
   <div className="auth-backdrop" aria-hidden="true">
    <span className="auth-grid" />
    <span className="auth-spotlight" />
    <span className="auth-orb auth-orb-1" />
    <span className="auth-orb auth-orb-2" />
    <span className="auth-orb auth-orb-3" />
   </div>

   <div className="auth-shell">
    <section
     className="auth-showcase"
     aria-label="Platform highlights"
     onMouseEnter={() => setPaused(true)}
     onMouseLeave={() => setPaused(false)}
     onFocus={() => setPaused(true)}
     onBlur={() => setPaused(false)}
    >
     <div className="auth-brand-row">
      <Link to="/" className="auth-brand-link">
       <span className="auth-brand-mark" aria-hidden="true" />
       <span>MarketPulse</span>
      </Link>
      <span className={`auth-api-pill auth-api-${apiState.status}`} role="status" aria-live="polite">
       <span className="auth-api-dot" aria-hidden="true" />
       {apiState.label}
      </span>
     </div>

     <p className="eyebrow">B2B SALES &amp; MARKETING INTELLIGENCE</p>
     <h2 className="auth-showcase-heading">Intelligence workspace for revenue teams.</h2>

     <div className="auth-tabs" role="tablist" aria-label="Workspace capabilities">
      {HIGHLIGHTS.map((item, index) => (
       <button
        key={item.id}
        type="button"
        role="tab"
        aria-selected={index === activeIndex}
        className={`auth-tab${index === activeIndex ? " active" : ""}`}
        onClick={() => setActiveIndex(index)}
       >
        {item.label}
       </button>
      ))}
     </div>

     <article className="auth-highlight-card" role="tabpanel">
      <h3>{activeHighlight.title}</h3>
      <p>{activeHighlight.description}</p>
      <ul className="auth-tag-list">
       {activeHighlight.tags.map(tag => (
        <li key={tag}>{tag}</li>
       ))}
      </ul>
     </article>

     <div className="auth-showcase-links">
      <Link to="/demo">Explore interactive demo website</Link>
      <Link to="/">System status</Link>
     </div>
    </section>

    <main className="auth-card auth-card-dynamic">
     <p className="eyebrow">{eyebrow}</p>
     <h1>{title}</h1>
     {subtitle && <p className="note auth-subtitle">{subtitle}</p>}
     {children}
     {footer && <div className="auth-footer">{footer}</div>}
    </main>
   </div>
  </div>
 );
}
