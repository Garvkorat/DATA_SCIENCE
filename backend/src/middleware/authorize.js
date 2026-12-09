import { httpError } from "../utils/httpError.js";
export function authorize(...allowedRoles) {
 return (req, _res, next) => {
  if (!req.user) return next(httpError(401, "Authentication required."));
  if (!allowedRoles.includes(req.user.role)) return next(httpError(403, "You do not have permission to perform this action."));
  next();
 };
}