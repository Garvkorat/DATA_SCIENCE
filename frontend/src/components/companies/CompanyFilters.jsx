import { ACCOUNT_STATUSES, COMPANY_SIZES } from "../../constants/companyOptions.js";

export default function CompanyFilters({ filters, onChange, onReset, showArchiveFilter }) {
 const set = (key, value) => onChange(current => ({ ...current, [key]: value, page: 1 }));
 return <section className="filter-panel" aria-label="Company filters">
  <label>Search company<input value={filters.search} placeholder="Name or website" onChange={e => set("search", e.target.value)} /></label>
  <label>Industry<input value={filters.industry} placeholder="e.g. Jewellery" onChange={e => set("industry", e.target.value)} /></label>
  <label>Location<input value={filters.location} placeholder="City or country" onChange={e => set("location", e.target.value)} /></label>
  <label>Company size<select value={filters.companySize} onChange={e => set("companySize", e.target.value)}><option value="">All sizes</option>{COMPANY_SIZES.map(value => <option key={value}>{value}</option>)}</select></label>
  <label>Account status<select value={filters.accountStatus} onChange={e => set("accountStatus", e.target.value)}><option value="">All statuses</option>{ACCOUNT_STATUSES.map(value => <option key={value}>{value}</option>)}</select></label>
  <label>Minimum intent score<input type="number" min="0" max="100" value={filters.intentMin} onChange={e => set("intentMin", e.target.value)} /></label>
  <label>Maximum intent score<input type="number" min="0" max="100" value={filters.intentMax} onChange={e => set("intentMax", e.target.value)} /></label>
  {showArchiveFilter && <label>Archived records<select value={filters.includeArchived} onChange={e => set("includeArchived", e.target.value)}><option value="false">Active only</option><option value="true">Archived only</option><option value="all">All records</option></select></label>}
  <label>Sort by<select value={filters.sortBy} onChange={e => set("sortBy", e.target.value)}><option value="updatedAt">Recently updated</option><option value="name">Company name</option><option value="employeeCount">Employee count</option><option value="annualRevenue">Annual revenue</option><option value="intentScore">Intent score</option><option value="createdAt">Date created</option></select></label>
  <label>Order<select value={filters.sortOrder} onChange={e => set("sortOrder", e.target.value)}><option value="desc">Descending</option><option value="asc">Ascending</option></select></label>
  <button type="button" className="secondary-button" onClick={onReset}>Clear filters</button>
 </section>;
}
