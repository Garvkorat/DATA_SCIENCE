import { Link, Route, Routes } from "react-router-dom";
import { getApiHealth } from "./services/apiClient.js";
import { useEffect, useState } from "react";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import RoleGuard from "./components/RoleGuard.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import AdminUsersPage from "./pages/AdminUsersPage.jsx";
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
import CampaignsPage from "./pages/CampaignsPage.jsx";
import CampaignForm from "./pages/CampaignForm.jsx";
import CampaignDetailsPage from "./pages/CampaignDetailsPage.jsx";

function HomePage() {
 const [health, setHealth] = useState({ loading: true, data: null, error: "" });
 useEffect(() => { getApiHealth().then(data => setHealth({ loading: false, data, error: "" })).catch(() => setHealth({ loading: false, data: null, error: "Cannot reach backend. Check API and MongoDB." })); }, []);
 return <main className="container"><p className="eyebrow">B2B SALES & MARKETING INTELLIGENCE</p><h1>MarketPulse</h1><p className="intro">A workspace for company accounts, leads, buying signals and sales performance.</p><section className="status-card" aria-live="polite"><h2>API connection</h2>{health.loading && <p>Checking API...</p>}{health.error && <p className="error">{health.error}</p>}{health.data && <><p className="success">{health.data.message}</p><p>API: {health.data.data.status}</p><p>Database: {health.data.data.database}</p></>}</section><p><Link to="/login">Sign in</Link> · <Link to="/register">Create account</Link> · <Link to="/demo">Try demo website</Link></p></main>;
}
function ForbiddenPage() { return <main className="container"><h1>Access denied</h1><p>You do not have permission to view this page.</p><Link to="/dashboard">Return to dashboard</Link></main>; }
export default function App() {
 return <AuthProvider><Routes>
  <Route path="/" element={<HomePage />} /><Route path="/login" element={<LoginPage />} /><Route path="/register" element={<RegisterPage />} /><Route path="/forbidden" element={<ForbiddenPage />} />
  <Route path="/demo" element={<DemoWebsite />} />
  <Route element={<ProtectedRoute />}>
   <Route path="/dashboard" element={<DashboardPage />} /><Route path="/profile" element={<ProfilePage />} />
   <Route path="/companies" element={<CompaniesPage />} /><Route path="/companies/new" element={<CompanyForm />} /><Route path="/companies/:companyId" element={<CompanyDetailsPage />} /><Route path="/companies/:companyId/edit" element={<CompanyForm />} />
   <Route element={<RoleGuard allowedRoles={["Admin", "Sales Manager", "Sales Representative"]} />}>
    <Route path="/contacts" element={<ContactsPage />} /><Route path="/contacts/new" element={<ContactForm />} /><Route path="/contacts/:contactId" element={<ContactDetailsPage />} /><Route path="/contacts/:contactId/edit" element={<ContactForm />} />
    <Route path="/leads" element={<LeadsPage />} /><Route path="/leads/new" element={<LeadForm />} /><Route path="/leads/:leadId" element={<LeadDetailsPage />} /><Route path="/leads/:leadId/edit" element={<LeadForm />} />
    <Route path="/activities" element={<ActivitiesPage />} />
   </Route>
   <Route element={<RoleGuard allowedRoles={["Admin", "Marketing Manager"]} />}><Route path="/campaigns" element={<CampaignsPage />} /><Route path="/campaigns/new" element={<RoleGuard allowedRoles={["Marketing Manager"]} />}><Route index element={<CampaignForm />} /></Route><Route path="/campaigns/:campaignId" element={<CampaignDetailsPage />} /><Route path="/campaigns/:campaignId/edit" element={<RoleGuard allowedRoles={["Marketing Manager"]} />}><Route index element={<CampaignForm />} /></Route></Route>
   <Route element={<RoleGuard allowedRoles={["Admin", "Marketing Manager"]} />}><Route path="/campaigns" element={<CampaignsPage />} /><Route path="/campaigns/new" element={<RoleGuard allowedRoles={["Marketing Manager"]} />}><Route index element={<CampaignForm />} /></Route><Route path="/campaigns/:campaignId" element={<CampaignDetailsPage />} /><Route path="/campaigns/:campaignId/edit" element={<RoleGuard allowedRoles={["Marketing Manager"]} />}><Route index element={<CampaignForm />} /></Route></Route>
   <Route element={<RoleGuard allowedRoles={["Admin"]} />}><Route path="/admin/users" element={<AdminUsersPage />} /></Route>
  </Route>
  <Route path="*" element={<main className="container"><h1>Page not found</h1><Link to="/">Go home</Link></main>} />
 </Routes></AuthProvider>;
}
