import { getDashboardAnalytics } from "../services/analyticsService.js";

export async function dashboard(req, res, next) {
  try {
    const data = await getDashboardAnalytics(req.user, req.validatedQuery);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
