import * as service from "../services/campaignService.js";
export async function list(req, res, next) { try { res.json({ success: true, data: await service.listCampaigns(req.user, req.validatedQuery) }); } catch (e) { next(e); } }
export async function create(req, res, next) { try { const data = await service.createCampaign(req.user, req.validatedBody); res.status(201).json({ success: true, data, message: "Campaign created and eligible companies selected." }); } catch (e) { next(e); } }
export async function get(req, res, next) { try { res.json({ success: true, data: { campaign: await service.getCampaign(req.user, req.params.campaignId) } }); } catch (e) { next(e); } }
export async function update(req, res, next) { try { const data = await service.updateCampaign(req.user, req.params.campaignId, req.validatedBody); res.json({ success: true, data, message: "Campaign updated." }); } catch (e) { next(e); } }
export async function audience(req, res, next) { try { res.json({ success: true, data: await service.listCampaignAccounts(req.user, req.params.campaignId, req.validatedQuery) }); } catch (e) { next(e); } }
export async function performance(req, res, next) { try { res.json({ success: true, data: { performance: await service.getCampaignPerformance(req.user, req.params.campaignId) } }); } catch (e) { next(e); } }
export async function refresh(req, res, next) { try { res.json({ success: true, data: await service.refreshCampaignAudience(req.user, req.params.campaignId), message: "Campaign audience refreshed from current company data." }); } catch (e) { next(e); } }
