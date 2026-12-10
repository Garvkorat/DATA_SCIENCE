process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/marketpulse-test";
process.env.JWT_SECRET ||= "test_only_secret_value_which_is_long_enough_123456789";
process.env.CLIENT_ORIGIN ||= "http://localhost:5173";
import test from "node:test";
import assert from "node:assert/strict";
const { default: Task, TASK_STATUSES } = await import("../src/models/Task.js");
const { default: Notification, NOTIFICATION_TYPES } = await import("../src/models/Notification.js");
const { buildTaskScope, buildTaskCompanyScope, effectiveTaskStatus, canAssignTask } = await import("../src/services/taskService.js");
const { validateTaskBody, validateTaskQuery, validateTaskStatusBody } = await import("../src/middleware/validateTask.js");
const { validateNotificationQuery } = await import("../src/middleware/validateNotification.js");
const { safeNotificationPayload } = await import("../src/services/notificationService.js");
function run(middleware,req){let error=null;middleware(req,{},value=>{error=value||null;});return error;}
const id="507f1f77bcf86cd799439011";
test("task visibility is restricted by role",()=>{
 assert.deepEqual(buildTaskScope({role:"Admin",_id:id}),{});
 assert.deepEqual(buildTaskScope({role:"Sales Manager",teamId:id}),{teamId:id});
 assert.deepEqual(buildTaskScope({role:"Sales Representative",_id:id}),{assignedTo:id});
 assert.deepEqual(buildTaskScope({role:"Marketing Manager",_id:id}),{_id:null});
});
test("an assigned lead permits its representative to link a task to that lead company only",()=>{
 const representative={role:"Sales Representative",_id:"rep-b"};
 assert.deepEqual(buildTaskCompanyScope(representative,{company:"company-owned-by-rep-a"}),{_id:"company-owned-by-rep-a"});
 assert.deepEqual(buildTaskCompanyScope(representative,null),{ownerUser:"rep-b"});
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
 for(const type of ["task_assigned","task_due_soon","lead_assigned","lead_status_changed","company_high_intent","campaign_target_reached"]) assert.ok(NOTIFICATION_TYPES.includes(type));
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
test("task and notification schemas use user references and soft archive",()=>{
 assert.equal(Task.schema.path("assignedTo").options.ref,"User");
 assert.equal(Task.schema.path("assignedBy").options.ref,"User");
 assert.equal(Task.schema.path("lead").options.ref,"Lead");
 assert.equal(Task.schema.path("isArchived").options.default,false);
 assert.equal(Notification.schema.path("recipient").options.ref,"User");
 assert.equal(Notification.schema.path("actor").options.ref,"User");
});

test("task assignee permission rejects inactive and cross-team users",()=>{
 assert.equal(canAssignTask({role:"Admin",_id:id},{_id:"rep",role:"Sales Representative",isActive:true}),true);
 assert.equal(canAssignTask({role:"Sales Manager",teamId:"team-a"},{_id:"rep",role:"Sales Representative",teamId:"team-a",isActive:true}),true);
 assert.equal(canAssignTask({role:"Sales Manager",teamId:"team-b"},{_id:"rep",role:"Sales Representative",teamId:"team-a",isActive:true}),false);
 assert.equal(canAssignTask({role:"Sales Representative",_id:id},{_id:"rep",role:"Sales Representative",isActive:true}),false);
 assert.equal(canAssignTask({role:"Admin"},{_id:"inactive",role:"Sales Representative",isActive:false}),false);
});
test("REST notification projection excludes metadata and CRM references",()=>{
 const value=safeNotificationPayload({_id:id,type:"task_assigned",title:"Task assigned",message:"A task was assigned.",metadata:{private:"secret"},task:id,createdAt:new Date()});
 assert.deepEqual(Object.keys(value).sort(),["createdAt","id","message","readAt","title","type"].sort());
});
