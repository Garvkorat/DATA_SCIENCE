export function errorHandler(error, req, res, next) {
 if (res.headersSent) return next(error);
 const statusCode = error.statusCode || (error.name === "ValidationError" || error.name === "CastError" ? 400 : error.code === 11000 || error.name === "VersionError" ? 409 : 500);
 if (statusCode >= 500) console.error("Request failed:", { method: req.method, path: req.path, statusCode });
 const message = statusCode === 500 ? "Internal server error" : error.name === "VersionError" ? "This record changed while you were editing it. Refresh and try again." : error.code === 11000 ? "A record with this value already exists." : error.message;
 res.status(statusCode).json({ success: false, message });
}