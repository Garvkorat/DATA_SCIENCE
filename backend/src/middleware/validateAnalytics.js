import { normalizeAnalyticsRange } from "../utils/analyticsRules.js";

export function validateAnalyticsQuery(req, _res, next) {
  try {
    const extra = Object.keys(req.query).find(key => !["startDate", "endDate"].includes(key));
    if (extra) {
      const error = new Error("Unsupported analytics query parameter: " + extra + ".");
      error.statusCode = 400;
      throw error;
    }
    req.validatedQuery = normalizeAnalyticsRange(req.query);
    next();
  } catch (error) {
    next(error);
  }
}
