import * as companyService from "../services/companyService.js";

export async function listAssignableOwners(req, res, next) {
 try { const owners = await companyService.listAssignableOwners(req.user); res.json({ success: true, data: { owners } }); }
 catch (error) { next(error); }
}

export async function listCompanies(req, res, next) {
 try { const result = await companyService.listCompanies(req.user, req.validatedQuery); res.json({ success: true, data: result }); }
 catch (error) { next(error); }
}
export async function createCompany(req, res, next) {
 try { const company = await companyService.createCompany(req.user, req.validatedBody); res.status(201).json({ success: true, data: { company }, message: "Company created successfully." }); }
 catch (error) { next(error); }
}
export async function getCompany(req, res, next) {
 try { const company = await companyService.getCompanyById(req.user, req.params.companyId); res.json({ success: true, data: { company } }); }
 catch (error) { next(error); }
}
export async function updateCompany(req, res, next) {
 try { const company = await companyService.updateCompany(req.user, req.params.companyId, req.validatedBody); res.json({ success: true, data: { company }, message: "Company updated successfully." }); }
 catch (error) { next(error); }
}
export async function archiveCompany(req, res, next) {
 try { const company = await companyService.archiveCompany(req.user, req.params.companyId); res.json({ success: true, data: { company }, message: "Company archived successfully." }); }
 catch (error) { next(error); }
}
export async function restoreCompany(req, res, next) {
 try { const company = await companyService.restoreCompany(req.user, req.params.companyId); res.json({ success: true, data: { company }, message: "Company restored successfully." }); }
 catch (error) { next(error); }
}
