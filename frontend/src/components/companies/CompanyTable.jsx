import { Link } from "react-router-dom";

export default function CompanyTable({ companies, canManage, canRestore, onArchive, onRestore, busyId }) {
 if (!companies.length) return <p className="empty-state">No companies match these filters. Try changing your search or create a company.</p>;
 return <div className="table-scroll"><table className="data-table">
  <thead><tr><th>Company</th><th>Industry</th><th>Location</th><th>Size</th><th>Status</th><th>Intent</th><th>Owner</th><th>Actions</th></tr></thead>
  <tbody>{companies.map(company => <tr key={company._id}>
   <td><Link to={`/companies/${company._id}`}><strong>{company.name}</strong></Link><small>{company.website || "No website"}</small></td>
   <td>{company.industry || "—"}</td><td>{company.location || "—"}</td><td>{company.companySize}</td><td>{company.isArchived ? "Archived" : company.accountStatus}</td><td><span className="intent-score">{company.intentScore}/100</span></td><td>{company.ownerUser?.name || "Unassigned"}</td>
   <td className="action-cell"><Link to={`/companies/${company._id}`}>View</Link>{canManage && !company.isArchived && <><Link to={`/companies/${company._id}/edit`}>Edit</Link><button className="danger-button" disabled={busyId === company._id} onClick={() => onArchive(company)}>{busyId === company._id ? "Archiving…" : "Archive"}</button></>}{canRestore && company.isArchived && <button disabled={busyId === company._id} onClick={() => onRestore(company)}>{busyId === company._id ? "Restoring…" : "Restore"}</button>}</td>
  </tr>)}</tbody>
 </table></div>;
}
