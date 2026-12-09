import mongoose from "mongoose";
import { httpError } from "../utils/httpError.js";
export function validateNotificationQuery(req,_res,next) {
 try {
  const extra=Object.keys(req.query).find(key=>!["page","limit","unreadOnly"].includes(key));
  if(extra)throw httpError(400,"Unsupported query parameter: "+extra+".");
  const page=Number(req.query.page||1),limit=Number(req.query.limit||20);
  if(!Number.isInteger(page)||page<1||page>10000||!Number.isInteger(limit)||limit<1||limit>100)throw httpError(400,"page must be 1–10000 and limit must be 1–100.");
  if(req.query.unreadOnly!==undefined&&!["true","false"].includes(req.query.unreadOnly))throw httpError(400,"unreadOnly must be true or false.");
  req.validatedQuery={page,limit,unreadOnly:req.query.unreadOnly==="true"};next();
 }catch(e){next(e);}
}
export function validateNotificationId(req,_res,next) {
 if(!mongoose.isValidObjectId(req.params.notificationId))return next(httpError(400,"Invalid notification ID."));
 next();
}
