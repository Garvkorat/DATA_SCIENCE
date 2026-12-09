import test from "node:test";
import assert from "node:assert/strict";
import Task from "../src/models/Task.js";
import Notification from "../src/models/Notification.js";
import { buildTaskScope, canAssignTask, getTaskDisplayStatus, dueSoonDedupeKey } from "../src/utils/taskRules.js";
import { validateTaskBody, validateTaskUpdateBody } from "../src/middleware/validateTasks.js";
import { validateNotificationQuery } from "../src/middleware/validateNotifications.js";

const oid = "507f1f77bcf86cd799439011";
function validate(middleware, req) { let error = null; middleware(req, {}, value => { error = value || null; }); return error; }

test("task visibility is scoped to role", () => {
 assert.deepEqual(buildTaskScope({ role: "Admin", _id: oid }), {});
 assert.deepEqual(buildTaskScope({ role: "Sales Manager", _id: oid, teamId: "507f1f77bcf86cd799439012" }), { teamId: "507f1f77bcf86cd799439012" });
 assert.deepEqual(buildTaskScope({ role: "Sales Representative", _id: oid }), { assignedTo: oid });
 assert.deepEqual(buildTaskScope({ role: "Marketing Manager", _id: oid }), { _id: null });
});
test("only authorized roles can assign tasks within their scope", () => {
 const rep = { _id: oid, role: "Sales Representative", teamId: "t1", isActive: true };
 assert.equal(canAssignTask(rep, rep), true);
 assert.equal(canAssignTask(rep, { ...rep, _id: "other" }), false);
 assert.equal(canAssignTask({ role: "Sales Manager", teamId: "t1" }, rep), true);
 assert.equal(canAssignTask({ role: "Sales Manager", teamId: "t2" }, rep), false);
 assert.equal(canAssignTask({ role: "Marketing Manager" }, rep), false);
});
test("overdue is derived and completed tasks are never overdue", () => {
 const now = new Date("2026-12-09T12:00:00.000Z");
 assert.equal(getTaskDisplayStatus({ status: "Pending", dueAt: "2026-12-09T11:00:00.000Z" }, now), "Overdue");
 assert.equal(getTaskDisplayStatus({ status: "In Progress", dueAt: "2026-12-09T13:00:00.000Z" }, now), "In Progress");
 assert.equal(getTaskDisplayStatus({ status: "Completed", dueAt: "2026-12-09T11:00:00.000Z" }, now), "Completed");
});
test("due-soon dedupe key changes only when task due date changes", () => {
 const task = { _id: oid, dueAt: "2026-12-10T10:00:00.000Z" };
 assert.equal(dueSoonDedupeKey(task), dueSoonDedupeKey(task));
 assert.match(dueSoonDedupeKey(task), new RegExp(oid));
});
test("task body rejects protected fields and invalid dates", () => {
 const base = { method: "POST", user: { role: "Sales Representative" }, body: { title: "Call customer", dueAt: "not-a-date" } };
 assert.match(validate(validateTaskBody, base).message, /dueAt/);
 const protectedReq = { method: "POST", user: { role: "Sales Representative" }, body: { title: "Call customer", dueAt: "2026-12-10T10:00:00.000Z", teamId: oid } };
 assert.match(validate(validateTaskBody, protectedReq).message, /protected field/);
});
test("task status API does not accept Overdue as a writable status", () => {
 const req = { body: { status: "Overdue" } };
 assert.match(validate(validateTaskUpdateBody, req).message, /Overdue is calculated/);
});
test("notification query validates pagination and unread filter", () => {
 const req = { query: { page: "1", limit: "10", unreadOnly: "true" } };
 assert.equal(validate(validateNotificationQuery, req), null);
 assert.equal(req.validatedQuery.unreadOnly, true);
 const invalid = { query: { unreadOnly: "yes" } };
 assert.match(validate(validateNotificationQuery, invalid).message, /unreadOnly/);
});
test("Task model persists only the three workflow states", () => {
 assert.deepEqual(Task.schema.path("status").enumValues, ["Pending", "In Progress", "Completed"]);
 assert.equal(Task.schema.path("dueAt").isRequired, true);
});
test("Notification dedupe key is unique and recipient is indexed", () => {
 assert.ok(Notification.schema.indexes().some(([keys, options]) => keys.dedupeKey === 1 && options.unique === true));
 assert.ok(Notification.schema.indexes().some(([keys]) => keys.recipient === 1));
});
