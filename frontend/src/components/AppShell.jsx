import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, useLocation, useNavigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import NotificationBell from "./notifications/NotificationBell.jsx";

const sections = [
  { title: "OVERVIEW", links: [
    { to: "/dashboard", label: "Dashboard", icon: "◫" }
  ]},
  { title: "CORE MODULES", links: [
    { to: "/companies", label: "Companies & intent", icon: "▦" },
    { to: "/contacts", label: "Contacts", icon: "◎", roles: ["Admin", "Sales Manager", "Sales Representative"] },
    { to: "/leads", label: "Leads", icon: "↗", roles: ["Admin", "Sales Manager", "Sales Representative"] },
    { to: "/activities", label: "Activity tracking", icon: "◷", roles: ["Admin", "Sales Manager", "Sales Representative"] },
    { to: "/campaigns", label: "Campaigns", icon: "✳", roles: ["Admin", "Marketing Manager"] },
    { to: "/tasks", label: "Tasks", icon: "✓", roles: ["Admin", "Sales Manager", "Sales Representative"] },
    { to: "/notifications", label: "Notifications", icon: "♧" }
  ]},
  { title: "DEMONSTRATION", links: [
    { to: "/demo", label: "Demo website", icon: "↗" }
  ]},
  { title: "ADMINISTRATION", links: [
    { to: "/admin/users", label: "User management", icon: "♙", roles: ["Admin"] },
    { to: "/admin/teams", label: "Sales teams", icon: "♧", roles: ["Admin"] }
  ]},
  { title: "ACCOUNT", links: [
    { to: "/profile", label: "My profile", icon: "◉" }
  ]}
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem("marketpulse-theme") === "dark" ? "dark" : "light"; }
    catch { return "light"; }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("marketpulse-theme", theme); } catch {}
  }, [theme]);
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
      <nav className="side-navigation" aria-label="Main navigation">
        {visibleSections.map(section => <div className="nav-section" key={section.title}>
          <p className="nav-section-title">{section.title}</p>
          {section.links.map(link => <NavLink key={link.to} to={link.to} end={link.to === "/dashboard"} onClick={() => setMobileOpen(false)} className={({ isActive }) => `side-nav-link ${isActive ? "active" : ""}`}>
            <span className="nav-icon" aria-hidden="true">{link.icon}</span><span>{link.label}</span>
          </NavLink>)}
        </div>)}
      </nav>
      <div className="sidebar-bottom">
        <Link className="sidebar-user" to="/profile" onClick={() => setMobileOpen(false)} aria-label="Open my profile">
          <span className="user-avatar">{initials}</span><span className="sidebar-user-copy"><strong>{user?.name || "User"}</strong><small>{user?.role || "Member"}</small></span>
        </Link>
        <button className="logout-icon" title="Log out" aria-label="Log out" onClick={signOut}>↪</button>
      </div>
    </aside>
    <div className="app-main">
      <header className="app-topbar">
        <button className="mobile-menu-button" aria-label="Open navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}>☰</button>
        <div className="topbar-heading"><span>WORKSPACE</span><strong>{pageTitle}</strong></div>
        <div className="topbar-actions"><span className="topbar-date">B2B sales &amp; marketing intelligence</span><button type="button" className="theme-toggle" onClick={() => setTheme(current => current === "light" ? "dark" : "light")} aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"} title={theme === "light" ? "Dark mode" : "Light mode"}><span aria-hidden="true">{theme === "light" ? "☾" : "☀"}</span><span className="theme-toggle-label">{theme === "light" ? "Dark" : "Light"}</span></button><NotificationBell/><Link className="topbar-avatar-link" to="/profile" aria-label="Open my profile"><span className="topbar-avatar" title={user?.name || "User"}>{initials}</span></Link></div>
      </header>
      <div className="app-content"><div className="app-content-inner"><div className="mobile-page-context">{pageTitle}</div><Outlet /></div></div>
    </div>
  </div>;
}

