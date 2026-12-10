import { useMemo, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import NotificationBell from "./notifications/NotificationBell.jsx";

const sections = [
  { title: "WORKSPACE", links: [{ to: "/dashboard", label: "Overview", icon: "◫" }] },
  { title: "SALES & CRM", links: [
    { to: "/companies", label: "Companies", icon: "▦" },
    { to: "/contacts", label: "Contacts", icon: "◎", roles: ["Admin", "Sales Manager", "Sales Representative"] },
    { to: "/leads", label: "Leads", icon: "↗", roles: ["Admin", "Sales Manager", "Sales Representative"] },
    { to: "/activities", label: "Activities", icon: "◷", roles: ["Admin", "Sales Manager", "Sales Representative"] },
    { to: "/tasks", label: "Tasks", icon: "✓", roles: ["Admin", "Sales Manager", "Sales Representative"] }
  ]},
  { title: "MARKETING", links: [{ to: "/campaigns", label: "Campaigns", icon: "✳", roles: ["Admin", "Marketing Manager"] }] },
  { title: "ADMINISTRATION", links: [
    { to: "/admin/teams", label: "Team management", icon: "⌘", roles: ["Admin"] },
    { to: "/admin/users", label: "User management", icon: "♙", roles: ["Admin"] }
  ]},
  { title: "PERSONAL", links: [
    { to: "/profile", label: "My profile", icon: "◉" },
    { to: "/notifications", label: "Notifications", icon: "♧" }
  ]}
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const visibleSections = useMemo(() => sections.map(section => ({
    ...section,
    links: section.links.filter(link => !link.roles || link.roles.includes(user?.role))
  })).filter(section => section.links.length), [user?.role]);
  const activeLink = sections.flatMap(section => section.links).filter(link => location.pathname === link.to || (link.to !== "/dashboard" && location.pathname.startsWith(link.to + "/"))).sort((a, b) => b.to.length - a.to.length)[0];
  const pageTitle = activeLink?.label || "Workspace";
  const initials = (user?.name || "User").split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();

  async function signOut() {
    try { await logout(); } catch {}
    finally { navigate("/login", { replace: true }); }
  }

  return <div className="app-shell">
    {mobileOpen && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <aside className={`app-sidebar ${mobileOpen ? "is-open" : ""}`}>
      <Link className="brand-lockup" to="/dashboard" onClick={() => setMobileOpen(false)}>
        <span className="brand-mark">M</span><span><strong>MarketPulse</strong><small>INTELLIGENCE PLATFORM</small></span>
      </Link>
      <div className="workspace-switch"><span className="workspace-avatar">MP</span><span><strong>My workspace</strong><small>Sales & marketing</small></span><span className="workspace-chevron">⌄</span></div>
      <nav className="side-navigation" aria-label="Main navigation">
        {visibleSections.map(section => <div className="nav-section" key={section.title}>
          <p className="nav-section-title">{section.title}</p>
          {section.links.map(link => <NavLink key={link.to} to={link.to} end={link.to === "/dashboard"} onClick={() => setMobileOpen(false)} className={({ isActive }) => `side-nav-link ${isActive ? "active" : ""}`}>
            <span className="nav-icon" aria-hidden="true">{link.icon}</span><span>{link.label}</span>
          </NavLink>)}
        </div>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-help"><span className="help-icon">?</span><span><strong>Need a hand?</strong><small>Visit the demo workspace</small><Link to="/demo">Explore demo ↗</Link></span></div>
        <div className="sidebar-user"><span className="user-avatar">{initials}</span><span className="sidebar-user-copy"><strong>{user?.name || "User"}</strong><small>{user?.role || "Member"}</small></span><button className="logout-icon" title="Log out" aria-label="Log out" onClick={signOut}>↪</button></div>
      </div>
    </aside>
    <div className="app-main">
      <header className="app-topbar">
        <button className="mobile-menu-button" aria-label="Open navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}>☰</button>
        <div className="topbar-heading"><span>WORKSPACE</span><strong>{pageTitle}</strong></div>
        <div className="topbar-actions"><span className="topbar-date">Sales intelligence at a glance</span><NotificationBell/><span className="topbar-avatar" title={user?.name || "User"}>{initials}</span></div>
      </header>
      <main className="app-content"><div className="app-content-inner"><div className="mobile-page-context">{pageTitle}</div><OutletFallback /></div></main>
    </div>
  </div>;
}

function OutletFallback() {
  const { Outlet } = requireRouter();
  return <Outlet />;
}

function requireRouter() {
  return { Outlet: requireOutlet };
}
function requireOutlet() {
  return null;
}
