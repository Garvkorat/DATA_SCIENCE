import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import CompanyFilters from "../components/companies/CompanyFilters.jsx";
import CompanyTable from "../components/companies/CompanyTable.jsx";
import { archiveCompany, fetchCompanies, restoreCompany } from "../services/companyService.js";

const initial = { search: "", industry: "", location: "", companySize: "", accountStatus: "", intentMin: "", intentMax: "", sortBy: "updatedAt", sortOrder: "desc", includeArchived: "false", page: 1, limit: 20 };
export default function CompaniesPage() {
 const { user } = useAuth();
 const [filters, setFilters] = useState(initial), [result, setResult] = useState({ companies: [], pagination: null }), [loading, setLoading] = useState(true), [error, setError] = useState(""), [message, setMessage] = useState(""), [busyId, setBusyId] = useState("");
 const canManage = ["Admin", "Sales Manager", "Sales Representative"].includes(user?.role);
 const canRestore = ["Admin", "Sales Manager"].includes(user?.role);
 const load = useCallback(async () => {
  setLoading(true); setError("");
  try {
   const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ""));
   const data = await fetchCompanies(params); setResult(data);
  } catch (err) { setError(err.response?.data?.message || "Unable to load companies."); }
  finally { setLoading(false); }
 }, [filters]);
 useEffect(() => { const timer = setTimeout(load, filters.search ? 300 : 0); return () => clearTimeout(timer); }, [load, filters.search]);
 async function handleArchive(company) {
  if (!window.confirm(`Archive ${company.name}? It will be hidden from active company lists.`)) return;
  setBusyId(company._id); setError(""); setMessage("");
  try { await archiveCompany(company._id); setMessage(`${company.name} was archived.`); await load(); }
  catch (err) { setError(err.response?.data?.message || "Unable to archive company."); }
  finally { setBusyId(""); }
 }
 async function handleRestore(company) {
  setBusyId(company._id); setError(""); setMessage("");
  try { await restoreCompany(company._id); setMessage(`${company.name} was restored.`); await load(); }
  catch (err) { setError(err.response?.data?.message || "Unable to restore company."); }
  finally { setBusyId(""); }
 }
 return <main className="container wide-container">
  <div className="page-heading"><div><p className="eyebrow">MARKETPULSE ACCOUNTS</p><h1>Companies</h1><p className="intro">Manage business accounts, search company information and prioritize buying interest.</p></div>{canManage && <Link className="primary-link" to="/companies/new">+ Add company</Link>}</div>
  <CompanyFilters filters={filters} onChange={setFilters} onReset={() => setFilters(initial)} showArchiveFilter={canRestore} />
  {message && <p className="success" role="status">{message}</p>}{error && <p className="error" role="alert">{error}</p>}
  {loading ? <section className="status-card" aria-live="polite">Loading companies…</section> : <CompanyTable companies={result.companies} canManage={canManage} canRestore={canRestore} onArchive={handleArchive} onRestore={handleRestore} busyId={busyId} />}
  {result.pagination && <nav className="pagination" aria-label="Company pages"><span>{result.pagination.total} companies · Page {result.pagination.page} of {Math.max(result.pagination.totalPages, 1)}</span><div><button className="secondary-button" disabled={!result.pagination.hasPreviousPage || loading} onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}>Previous</button><button className="secondary-button" disabled={!result.pagination.hasNextPage || loading} onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}>Next</button></div></nav>}
 </main>;
}
