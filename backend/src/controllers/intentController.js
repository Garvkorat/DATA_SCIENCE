import * as intentScoringService from "../services/intentScoringService.js";

export async function recalculateCompanyIntent(req, res, next) {
 try {
  const result = await intentScoringService.recalculateIntentForUser(req.user, req.params.companyId);
  res.json({
   success: true,
   data: { intent: result },
   message: "Company buying-intent score recalculated successfully."
  });
 } catch (error) { next(error); }
}
