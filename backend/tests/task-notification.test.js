import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Task, { TASK_STATUSES } from "../src/models/Task.js";
import Notification, { NOTIFICATION_TYPES } from "../src/models/Notification.js";
import { safeNotificationPayload } from "../src/services/notificationService.js";
import { buildTaskScope, effectiveTaskStatus, canAssignTask } from "../src/services/taskService.js";
import { validateTaskBody, validateTaskQuery, validateTaskStatusBody } from "../src/middleware/validateTask.js";
import { validateNotificationQuery } from "../src/middleware/validateNotification.js";
function run(middleware,req){let error=null;middleware(req,{},value=>{error=value||null;});return error;}
const id="507f1f77bcf86cd799439011";
test("task visibility is restricted by role",()=>{
 assert.deepEqual(buildTaskScope({role:"Admin",_id:id}),{});
 assert.deepEqual(buildTaskScope({role:"Sales Manager",teamId:id}),{teamId:id});
 assert.deepEqual(buildTaskScope({role:"Sales Representative",_id:id}),{assignedTo:id});
 assert.deepEqual(buildTaskScope({role:"Marketing Manager",_id:id}),{_id:null});
});
test("Overdue is derived and completed tasks never become overdue",()=>{
 const now=new Date("2026-12-09T12:00:00.000Z");
 assert.equal(effectiveTaskStatus({status:"Pending",dueAt:"2026-12-09T11:00:00.000Z"},now),"Overdue");
 assert.equal(effectiveTaskStatus({status:"In Progress",dueAt:"2026-12-09T13:00:00.000Z"},now),"In Progress");
 assert.equal(effectiveTaskStatus({status:"Completed",dueAt:"2026-12-09T11:00:00.000Z"},now),"Completed");
});
test("task create validates required link, due date and assignee ID",()=>{
 const req={method:"POST",body:{title:"Call the buyer",dueAt:"2026-12-10T10:00:00.000Z",companyId:id,assignedToId:id}};
 assert.equal(run(validateTaskBody,req),null);
 assert.equal(req.validatedBody.companyId,id);
 const invalid={method:"POST",body:{title:"Call buyer",dueAt:"bad-date",companyId:id}};
 assert.match(run(validateTaskBody,invalid).message,/dueAt/);
});
test("task validation rejects client-controlled ownership and status fields",()=>{
 const req={method:"POST",body:{title:"Call buyer",dueAt:"2026-12-10T10:00:00.000Z",companyId:id,teamId:id}};
 assert.match(run(validateTaskBody,req).message,/protected field/);
 const status={body:{status:"Overdue"}};
 assert.match(run(validateTaskStatusBody,status).message,/Pending/);
});
test("task list supports derived Overdue filter but only persisted workflow states",()=>{
 const req={query:{status:"Overdue",page:"1",limit:"20"}};
 assert.equal(run(validateTaskQuery,req),null);
 assert.equal(req.validatedQuery.status,"Overdue");
 assert.deepEqual(TASK_STATUSES,["Pending","In Progress","Completed"]);
 assert.deepEqual(Task.schema.path("status").enumValues,TASK_STATUSES);
});
test("notification types cover supported task and CRM events",()=>{
 assert.ok(NOTIFICATION_TYPES.includes("task_assigned"));
 assert.ok(NOTIFICATION_TYPES.includes("task_due_soon"));
 assert.ok(NOTIFICATION_TYPES.includes("lead_assigned"));
 assert.ok(NOTIFICATION_TYPES.includes("lead_status_changed"));
 assert.ok(NOTIFICATION_TYPES.includes("company_high_intent"));
});
test("notification dedupe key is unique and recipient indexed",()=>{
 const indexes=Notification.schema.indexes();
 assert.equal(indexes.find(([keys])=>keys.dedupeKey===1)?.[1]?.unique,true);
 assert.ok(indexes.some(([keys])=>keys.recipient===1));
});
test("notification history filters unread-only and rejects invalid query values",()=>{
 const req={query:{page:"1",limit:"10",unreadOnly:"true"}};
 assert.equal(run(validateNotificationQuery,req),null);
 assert.equal(req.validatedQuery.unreadOnly,true);
 const invalid={query:{unreadOnly:"yes"}};
 assert.match(run(validateNotificationQuery,invalid).message,/unreadOnly/);
});
test("task and notification schemas use user references",()=>{
 assert.equal(Task.schema.path("assignedTo").options.ref,"User");
 assert.equal(Task.schema.path("lead").options.ref,"Lead");
 assert.equal(Notification.schema.path("recipient").options.ref,"User");
});

test("task assignee permission rejects inactive, cross-team and non-sales users",()=>{
 assert.equal(canAssignTask({role:"Admin",_id:id},{_id:"rep",role:"Sales Representative",isActive:true}),true);
 assert.equal(canAssignTask({role:"Sales Manager",teamId:"team-a"},{_id:"rep",role:"Sales Representative",teamId:"team-a",isActive:true}),true);
 assert.equal(canAssignTask({role:"Sales Manager",teamId:"team-b"},{_id:"rep",role:"Sales Representative",teamId:"team-a",isActive:true}),false);
 assert.equal(canAssignTask({role:"Sales Representative",_id:id},{_id:"rep",role:"Sales Representative",isActive:true}),false);
 assert.equal(canAssignTask({role:"Admin"},{_id:"inactive",role:"Sales Representative",isActive:false}),false);
});
test("socket-safe notification projection omits private metadata and record references",()=>{
 assert.deepEqual(Object.keys(safeNotificationPayload({_id:id,type:"task_assigned",title:"Task assigned",message:"A task was assigned.",metadata:{secret:"private"},task:id,createdAt:new Date()})).sort(),["createdAt","id","message","readAt","title","type"].sort());
});
