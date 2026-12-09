import mongoose from "mongoose";
import { httpError } from "../utils/httpError.js";
import { TASK_PRIORITIES, TASK_STATUSES } from "../models/Task.js";
const id = (value, field) => { if (typeof value !== "string" || !mongoose.isValidObjectId(value)) throw httpError(400, "Invalid " + field + "."); return value; };
const text = (value, field, max, min = 0) => { if (typeof value !== "string" || value.trim().length < min || value.trim().length > max) throw httpError(400, field + " must contain " + min + "–" + max + " characters."); return value.trim(); };
function body(req, allowed) {
 if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) throw httpError(400, "A valid JSON body is required.");
 const extra = Object.keys(req.body).find(key => !allowed.includes(key));
 if (extra) throw httpError(400, "Unexpected or protected field: " + extra + ".");
}
export function validateTaskBody(req,_res,next) {
 try {
  const allowed = ["title","description","companyId","leadId","dueAt","assignedToId","priority"];
  body(req, allowed); const b=req.body, out={};
  if (req.method === "POST" && !b.title) throw httpError(400,"title is required.");
  if (b.title !== undefined) out.title=text(b.title,"title",160,3);
  if (b.description !== undefined) out.description=text(b.description,"description",3000);
  for (const key of ["companyId","leadId","assignedToId"]) if (b[key] !== undefined && b[key] !== "") out[key]=id(b[key],key);
  if (req.method === "POST" && !b.companyId && !b.leadId) throw httpError(400,"companyId or leadId is required.");
  if (b.dueAt !== undefined) { const date=new Date(b.dueAt); if (!b.dueAt || Number.isNaN(date.getTime())) throw httpError(400,"dueAt must be a valid date."); out.dueAt=date; }
  if (req.method === "POST" && !out.dueAt) throw httpError(400,"dueAt is required.");
  if (b.priority !== undefined) { if (!TASK_PRIORITIES.includes(b.priority)) throw httpError(400,"Invalid task priority."); out.priority=b.priority; }
  if (req.method === "POST" && ["Admin","Sales Manager"].includes(req.user?.role) && !out.assignedToId) throw httpError(400,"Select a Sales Representative for this task.");
  req.validatedBody=out; next();
 } catch(e) { next(e); }
}
export function validateTaskId(req,_res,next) { if (!mongoose.isValidObjectId(req.params.taskId)) return next(httpError(400,"Invalid task ID.")); next(); }
export function validateTaskStatusBody(req,_res,next) {
 try { body(req,["status"]); if (!TASK_STATUSES.includes(req.body.status)) throw httpError(400,"Status must be Pending, In Progress, or Completed. Overdue is calculated from dueAt."); req.validatedBody={status:req.body.status}; next(); }
 catch(e) { next(e); }
}
export function validateTaskQuery(req,_res,next) {
 try {
  const extra=Object.keys(req.query).find(key=>!["status","priority","page","limit","sortOrder","assignedToId","companyId"].includes(key));
  if(extra)throw httpError(400,"Unsupported query parameter: "+extra+".");
  const page=Number(req.query.page||1),limit=Number(req.query.limit||20);
  if(!Number.isInteger(page)||page<1||page>10000||!Number.isInteger(limit)||limit<1||limit>100)throw httpError(400,"page must be 1–10000 and limit must be 1–100.");
  if(req.query.status&&!TASK_STATUSES.includes(req.query.status)&&req.query.status!=="Overdue")throw httpError(400,"Invalid task status.");
  if(req.query.priority&&!TASK_PRIORITIES.includes(req.query.priority))throw httpError(400,"Invalid task priority.");
  if(req.query.sortOrder&& !["asc","desc"].includes(req.query.sortOrder))throw httpError(400,"sortOrder must be asc or desc.");
  const out={page,limit,status:req.query.status,priority:req.query.priority,sortOrder:req.query.sortOrder};
  if(req.query.assignedToId)out.assignedToId=id(req.query.assignedToId,"assignedToId");
  if(req.query.companyId)out.companyId=id(req.query.companyId,"companyId");
  req.validatedQuery=out; next();
 }catch(e){next(e);}
}
