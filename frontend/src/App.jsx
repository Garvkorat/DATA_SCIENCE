import { Link, Route, Routes } from "react-router-dom";
import { getApiHealth } from "./services/apiClient.js";
import { useEffect, useState } from "react";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import RoleGuard from "./components/RoleGuard.jsx";
import AppShell from "./components/AppShell.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import AdminUsersPage from "./pages/AdminUsersPage.jsx";
import TeamsPage from "./pages/TeamsPage.jsx";
import CompaniesPage from "./pages/CompaniesPage.jsx";
import CompanyDetailsPage from "./pages/CompanyDetailsPage.jsx";
import CompanyForm from "./components/companies/CompanyForm.jsx";
import ContactsPage from "./pages/ContactsPage.jsx";
import ContactDetailsPage from "./pages/ContactDetailsPage.jsx";
import ContactForm from "./components/contacts/ContactForm.jsx";
import LeadsPage from "./pages/LeadsPage.jsx";
import LeadDetailsPage from "./pages/LeadDetailsPage.jsx";
import LeadForm from "./components/leads/LeadForm.jsx";
import DemoWebsite from "./pages/DemoWebsite.jsx";
import ActivitiesPage from "./pages/ActivitiesPage.jsx";
import CampaignsPage from "./pages/CampaignsPage.jsx";
import CampaignForm from "./pages/CampaignForm.jsx";
import CampaignDetailsPage from "./pages/CampaignDetailsPage.jsx";
import TasksPage from "./pages/TasksPage.jsx";
import TaskDetailsPage from "./pages/TaskDetailsPage.jsx";
import NotificationsPage from "./pages/NotificationsPage.jsx";

const modules=[
 ["01","▦","Company intelligence","Manage account profiles, industries, ownership and account-level buying signals."],
 ["02","◎","Contacts & leads","Connect decision makers to accounts and move opportunities through the sales pipeline."],
 ["03","⌁","Website activity","Understand which pages prospects visit and which actions show meaningful interest."],
 ["04","↗","Buying intent scoring","Prioritise accounts with transparent activity scores and Low, Medium and High tiers."],
 ["05","✳","Campaign management","Plan campaigns, define target audiences and monitor outcomes across the team."],
 ["06","◷","Analytics, tasks & alerts","Measure performance, assign follow-ups and keep work moving with notifications."]
];
function HomePage(){
 const [api,setApi]=useState("checking");
 const [theme,setTheme]=useState(()=>{try{return localStorage.getItem("marketpulse-theme")==="dark"?"dark":"light"}catch{return "light"}});
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem("marketpulse-theme",theme)}catch{}},[theme]);
 useEffect(()=>{let live=true;getApiHealth().then(()=>live&&setApi("online")).catch(()=>live&&setApi("offline"));return()=>{live=false}},[]);
 return <main className="landing">
  <header className="lp-nav"><Link to="/" className="lp-brand"><b>M</b><span>MarketPulse<small>SALES INTELLIGENCE</small></span></Link><nav><a href="#platform">Platform</a><a href="#workflow">How it works</a><a href="#teams">For teams</a></nav><div className="lp-nav-actions"><button type="button" className="lp-theme-toggle" onClick={()=>setTheme(current=>current==="light"?"dark":"light")} aria-label={theme==="light"?"Switch to dark mode":"Switch to light mode"} title={theme==="light"?"Dark mode":"Light mode"}><span aria-hidden="true">{theme==="light"?"☾":"☀"}</span><span>{theme==="light"?"Dark":"Light"}</span></button><Link to="/login" className="lp-login">Sign in</Link><Link to="/register" className="lp-nav-cta">Get started ↗</Link></div></header>
  <section className="lp-hero lp-reveal"><div className="lp-copy"><span className="lp-kicker">● B2B SALES & MARKETING INTELLIGENCE</span><h1>Turn every signal into your <em>next opportunity.</em></h1><p>One connected workspace to understand your accounts, spot buying intent, manage your pipeline and help every team move with clarity.</p><div className="lp-actions"><Link to="/register" className="lp-primary">Explore MarketPulse <b>→</b></Link><Link to="/demo" className="lp-secondary">Open interactive demo</Link></div><small className="lp-proof">✓ Built for connected sales and marketing teams · Role-based access</small></div>
  <div className="lp-art lp-art-animated"><div className="lp-orbit"></div><div className="lp-mock"><div className="lp-mock-head"><span>● ● ●</span> MARKETPULSE / OVERVIEW</div><div className="lp-mock-body"><aside><b>M</b><i></i><i></i><i></i><i></i></aside><div className="lp-mock-content"><small>YOUR WORKSPACE</small><h3>Sales overview</h3><p>Know what needs your attention.</p><div className="lp-mock-stats"><div><small>Pipeline</small><b>In focus</b><em>↗ Opportunities</em></div><div><small>Buying intent</small><b>Prioritised</b><em>◎ Account signals</em></div></div><div className="lp-bars"><b>Engagement overview</b><div>{[35,52,43,68,57,82,72,96,77,100].map((v,i)=><i key={i} style={{height:v+"%"}}/>)}</div></div><div className="lp-mock-foot"><span>◎ &nbsp; Clear next steps</span><strong>Live workspace</strong></div></div></div></div><div className="lp-float">✦ &nbsp; <span><small>BUYING SIGNALS</small><b>Intent, made actionable</b></span></div><small className="lp-caption">ONE VIEW · CONNECTED TEAMS · BETTER FOLLOW-THROUGH</small></div></section>
  <div className="lp-strip"><small>ONE CONNECTED PLATFORM</small><b>ACCOUNTS　✳　CONTACTS　✳　PIPELINE　✳　CAMPAIGNS　✳　INSIGHTS</b></div>
  <section className="lp-section lp-reveal" id="platform"><div className="lp-section-head"><div><small>THE PLATFORM</small><h2>Everything connected.<br/><em>Nothing overlooked.</em></h2></div><p>From the first website visit to the next sales conversation, bring the important parts of your go-to-market workflow together.</p></div><div className="lp-grid">{modules.map(([n,ic,t,d])=><article key={n}><div><b>{ic}</b><small>{n}</small></div><h3>{t}</h3><p>{d}</p><i>↗</i></article>)}</div></section>
  <section className="lp-workflow lp-reveal" id="workflow"><div><small> A CLEARER WORKFLOW</small><h2>From signal to<br/><em>meaningful action.</em></h2><p>Capture activity, connect it to the right account, prioritise intent and help the right teammate take the next step.</p><Link to="/demo">See the demo experience →</Link></div><div className="lp-steps">{[["01","Capture engagement","Record website visits and meaningful prospect actions.","⌁"],["02","Understand intent","Turn activity into clear account-level buying signals.","◎"],["03","Coordinate the team","Assign leads, campaigns and follow-up tasks.","↗"],["04","Measure progress","Use role-aware analytics to see what is moving.","▥"]].map(x=><article key={x[0]}><small>{x[0]}</small><span><b>{x[1]}</b><p>{x[2]}</p></span><i>{x[3]}</i></article>)}</div></section>
  <section className="lp-teams lp-reveal" id="teams"><div><small>MADE FOR THE WAY TEAMS WORK</small><h2>One workspace.<br/><em>Clear responsibilities.</em></h2></div><div className="lp-role-grid"><article><small>01 / ADMIN</small><h3>Govern the workspace</h3><p>Manage users, access and the shared platform.</p></article><article><small>02 / SALES</small><h3>Build relationships</h3><p>Manage accounts, contacts, leads and follow-ups.</p></article><article><small>03 / MARKETING</small><h3>Drive engagement</h3><p>Coordinate campaigns and understand performance.</p></article></div></section>
  <section className="lp-cta lp-reveal"><div><small>READY FOR A CLEARER VIEW?</small><h2>Make your next move<br/>a more informed one.</h2><p>Bring your sales and marketing workflow into one connected workspace.</p></div><div><Link to="/register" className="lp-primary">Get started →</Link><Link to="/login">Sign in to workspace</Link><small className={api==="online"?"api-good":api==="offline"?"api-bad":""}><i></i>{api==="online"?"API service reachable":api==="offline"?"API currently unavailable":"Checking service connection"}</small></div></section>
  <footer className="lp-footer"><Link to="/" className="lp-brand"><b>M</b><span>MarketPulse<small>SALES INTELLIGENCE</small></span></Link><span>Connected intelligence for better decisions.</span><span>© {new Date().getFullYear()} MarketPulse</span></footer>
 </main>
}
function ForbiddenPage(){return <main className="container"><h1>Access denied</h1><p>You do not have permission to view this page.</p><Link to="/dashboard">Return to dashboard</Link></main>}
export default function App(){return <AuthProvider><Routes>
<Route path="/" element={<HomePage/>}/><Route path="/login" element={<LoginPage/>}/><Route path="/forgot-password" element={<ForgotPasswordPage/>}/><Route path="/register" element={<RegisterPage/>}/><Route path="/forbidden" element={<ForbiddenPage/>}/><Route path="/demo" element={<DemoWebsite/>}/>
<Route element={<ProtectedRoute/>}><Route element={<AppShell/>}>
<Route path="/dashboard" element={<DashboardPage/>}/><Route path="/profile" element={<ProfilePage/>}/><Route path="/notifications" element={<NotificationsPage/>}/>
<Route path="/companies" element={<CompaniesPage/>}/><Route path="/companies/new" element={<CompanyForm/>}/><Route path="/companies/:companyId" element={<CompanyDetailsPage/>}/><Route path="/companies/:companyId/edit" element={<CompanyForm/>}/>
<Route element={<RoleGuard allowedRoles={["Admin","Sales Manager","Sales Representative"]}/>}>
<Route path="/contacts" element={<ContactsPage/>}/><Route path="/contacts/new" element={<ContactForm/>}/><Route path="/contacts/:contactId" element={<ContactDetailsPage/>}/><Route path="/contacts/:contactId/edit" element={<ContactForm/>}/>
<Route path="/leads" element={<LeadsPage/>}/><Route path="/leads/new" element={<LeadForm/>}/><Route path="/leads/:leadId" element={<LeadDetailsPage/>}/><Route path="/leads/:leadId/edit" element={<LeadForm/>}/><Route path="/activities" element={<ActivitiesPage/>}/><Route path="/tasks" element={<TasksPage/>}/><Route path="/tasks/:taskId" element={<TaskDetailsPage/>}/>
</Route><Route element={<RoleGuard allowedRoles={["Admin","Marketing Manager"]}/>}>
<Route path="/campaigns" element={<CampaignsPage/>}/><Route path="/campaigns/new" element={<RoleGuard allowedRoles={["Marketing Manager"]}/> }><Route index element={<CampaignForm/>}/></Route><Route path="/campaigns/:campaignId" element={<CampaignDetailsPage/>}/><Route path="/campaigns/:campaignId/edit" element={<RoleGuard allowedRoles={["Marketing Manager"]}/> }><Route index element={<CampaignForm/>}/></Route>
</Route><Route element={<RoleGuard allowedRoles={["Admin"]}/> }><Route path="/admin/users" element={<AdminUsersPage/>}/><Route path="/admin/teams" element={<TeamsPage/>}/></Route>
</Route></Route><Route path="*" element={<main className="container"><h1>Page not found</h1><Link to="/">Go home</Link></main>}/>
</Routes></AuthProvider>}
