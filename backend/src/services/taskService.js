import mongoose from "mongoose";
import Task, { TASK_STATUSES } from "../models/Task.js";
import Company from "../models/Company.js";
import Lead from "../models/Lead.js";
import User from "../models/User.js";
import { buildCompanyScope } from "./companyService.js";
import { buildLeadScope } from "./leadService.js";
import { httpError } from "../utils/httpError.js";
import { createNotification } from "./notificationService.js";
const idOf = value => String(value?._id || value);
function assertTaskRole(user) {
 if (!["Admin", "Sales Manager", "Sales Representative"].includes(user.role)) throw httpError(403, "You do not have permission to manage sales tasks.");
}
export function buildTaskScope(user) {
 if (user.role === "Admin") return {};
 if (user.role === "Sales Manager") return user.teamId ? { teamId: user.teamId } : { _id: null };
 if (user.role === "Sales Representative") return { assignedTo: user._id };
 return { _id: null };
}
export function canAssignTask(actor, target) {
 if (!actor || !target || !target.isActive || target.role !== "Sales Representative") return false;
 if (actor.role === "Admin") return true;
 if (actor.role === "Sales Manager") return Boolean(actor.teamId) && idOf(actor.teamId) === idOf(target.teamId);
 if (actor.role === "Sales Representative") return idOf(actor._id) === idOf(target._id);
 return false;
}
export function effectiveTaskStatus(task, now = new Date()) {
 if (task.status !== "Completed" && new Date(task.dueAt).getTime() < now.getTime()) return "Overdue";
 return task.status;
}
function present(task) {
 if (!task) return task;
 const value = task.toObject ? task.toObject() : { ...task };
 value.workflowStatus = value.status;
 value.status = effectiveTaskStatus(value);
 return value;
}
async function resolveAssignee(user, requestedId) {
 const targetId = requestedId || (user.role === "Sales Representative" ? user._id : null);
 if (!targetId || !mongoose.isValidObjectId(targetId)) throw httpError(400, "Select a valid active Sales Representative.");
 if (user.role === "Sales Representative" && idOf(targetId) !== idOf(user._id)) throw httpError(403, "You can assign tasks only to yourself.");
 const target = await User.findOne({ _id: targetId, isActive: true, role: "Sales Representative" }).select("_id teamId role isActive");
 if (!target || !canAssignTask(user, target)) throw httpError(403, "You cannot assign tasks to this user.");
 return target;
}
export function buildTaskCompanyScope(user, lead) {
 // An authorized lead grants access to its linked company for this task only.
 // This does not widen the representative's general company-list or detail scope.
 return lead ? { _id: lead.company } : buildCompanyScope(user);
}

async function resolveLinks(user, companyId, leadId) {
 if (!companyId && !leadId) throw httpError(400, "Link the task to a company or a lead.");
 let company = null, lead = null;
 if (leadId) {
  if (!mongoose.isValidObjectId(leadId)) throw httpError(400, "Invalid lead ID.");
  lead = await Lead.findOne({ _id: leadId, ...buildLeadScope(user), isArchived: false }).select("_id company teamId");
  if (!lead) throw httpError(404, "Lead not found or not accessible.");
 }
 const resolvedCompanyId = companyId || lead?.company;
 if (!mongoose.isValidObjectId(resolvedCompanyId)) throw httpError(400, "Invalid company ID.");
 company = await Company.findOne({ _id: resolvedCompanyId, ...buildTaskCompanyScope(user, lead), isArchived: false }).select("_id teamId");
 if (!company) throw httpError(404, "Company not found or not accessible.");
 if (lead && idOf(lead.company) !== idOf(company._id)) throw httpError(400, "The selected lead does not belong to the selected company.");
 return { company: company._id, lead: lead?._id || null, teamId: lead?.teamId || company.teamId || null };
}
async function accessibleTask(user, taskId) {
 if (!mongoose.isValidObjectId(taskId)) throw httpError(400, "Invalid task ID.");
 const task = await Task.findOne({ _id: taskId, ...buildTaskScope(user), isArchived: false });
 if (!task) throw httpError(404, "Task not found.");
 return task;
}
async function sendAssignmentNotification(task, actor) {
 try {
  await createNotification({
   recipient: task.assignedTo, actor, task: task._id, company: task.company, lead: task.lead,
   type: "task_assigned", title: "A task was assigned to you",
   message: "You have been assigned a new follow-up task.",
   dedupeKey: `task-assigned:${task._id}:${task.assignedTo}:${task.assignedAt.getTime()}`,
   metadata: { taskId: String(task._id), assignedBy: String(actor) }
  });
 } catch (error) { console.error("Task assignment notification failed:", error.message); }
}
export async function listAssignableUsers(user) {
 assertTaskRole(user);
 const filter = { role: "Sales Representative", isActive: true };
 if (user.role === "Sales Manager") {
  if (!user.teamId) return [];
  filter.teamId = user.teamId;
 }
 if (user.role === "Sales Representative") filter._id = user._id;
 return User.find(filter).select("name email teamId").sort({ name: 1 }).limit(200).lean();
}
export async function listTasks(user, query) {
 assertTaskRole(user);
 const filter = { ...buildTaskScope(user), isArchived: false };
 if (query.status === "Overdue") {
  filter.status = { $in: ["Pending", "In Progress"] };
  filter.dueAt = { $lt: new Date() };
 } else if (query.status) filter.status = query.status;
 if (query.priority) filter.priority = query.priority;
 if (query.assignedToId && user.role !== "Sales Representative") filter.assignedTo = query.assignedToId;
 if (query.companyId) filter.company = query.companyId;
 const [tasks, total] = await Promise.all([
  Task.find(filter).populate("assignedTo", "name email").populate("assignedBy", "name").populate("company", "name").populate("lead", "title status")
   .sort({ dueAt: query.sortOrder === "desc" ? -1 : 1, _id: 1 }).skip((query.page - 1) * query.limit).limit(query.limit).lean(),
  Task.countDocuments(filter)
 ]);
 return { tasks: tasks.map(present), pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit), hasNextPage: query.page * query.limit < total, hasPreviousPage: query.page > 1 } };
}
export async function getTask(user, taskId) {
 assertTaskRole(user);
 const task = await accessibleTask(user, taskId);
 const populated = await Task.findById(task._id).populate("assignedTo", "name email role").populate("assignedBy", "name").populate("company", "name industry").populate("lead", "title status").populate("createdBy", "name").lean();
 return present(populated);
}
export async function createTask(user, body) {
 assertTaskRole(user);
 const dueAt = new Date(body.dueAt);
 if (!Number.isFinite(dueAt.getTime()) || dueAt <= new Date()) throw httpError(400, "Task due date must be in the future.");
 const links = await resolveLinks(user, body.companyId, body.leadId);
 const assignee = await resolveAssignee(user, body.assignedToId);
 const assignedAt = new Date();
 const task = await Task.create({
  title: body.title, description: body.description || "", ...links,
  assignedTo: assignee._id, assignedBy: user._id, assignedAt, teamId: assignee.teamId || null,
  dueAt, priority: body.priority || "Medium", status: "Pending",
  createdBy: user._id, updatedBy: user._id
 });
 if (idOf(task.assignedTo) !== idOf(user._id)) await sendAssignmentNotification(task, user._id);
 return getTask(user, task._id);
}
export async function updateTask(user, taskId, body) {
 assertTaskRole(user);
 const task = await accessibleTask(user, taskId);
 if (task.status === "Completed") throw httpError(409, "Completed tasks cannot be edited.");
 if (body.dueAt !== undefined) {
  const dueAt = new Date(body.dueAt);
  if (!Number.isFinite(dueAt.getTime()) || dueAt <= new Date()) throw httpError(400, "Task due date must be in the future.");
  task.dueAt = dueAt;
 }
 if (body.title !== undefined) task.title = body.title;
 if (body.description !== undefined) task.description = body.description;
 if (body.priority !== undefined) task.priority = body.priority;
 if (body.companyId !== undefined || body.leadId !== undefined) {
  const links = await resolveLinks(user, body.companyId || task.company, body.leadId === undefined ? task.lead : body.leadId);
  task.company = links.company; task.lead = links.lead;
 }
 let reassigned = false;
 if (body.assignedToId !== undefined) {
  if (!["Admin", "Sales Manager"].includes(user.role)) throw httpError(403, "Only Admin or Sales Manager can reassign tasks.");
  const assignee = await resolveAssignee(user, body.assignedToId);
  if (idOf(task.assignedTo) !== idOf(assignee._id)) {
   task.assignedTo = assignee._id; task.teamId = assignee.teamId || null; task.assignedBy = user._id; task.assignedAt = new Date(); reassigned = true;
  }
 }
 task.updatedBy = user._id;
 await task.save();
 if (reassigned) await sendAssignmentNotification(task, user._id);
 return getTask(user, task._id);
}
export async function changeTaskStatus(user, taskId, status) {
 assertTaskRole(user);
 if (!TASK_STATUSES.includes(status)) throw httpError(400, "Invalid task status.");
 const task = await accessibleTask(user, taskId);
 task.status = status; task.completedAt = status === "Completed" ? new Date() : null; task.updatedBy = user._id;
 await task.save();
 return getTask(user, task._id);
}
export async function archiveTask(user, taskId) {
 assertTaskRole(user);
 const task = await accessibleTask(user, taskId);
 task.isArchived = true; task.updatedBy = user._id;
 await task.save();
 return { archived: true };
}
export async function createDueSoonNotifications() {
 const now = new Date(), cutoff = new Date(now.getTime() + 24 * 60 * 60 * 1000);
 const tasks = await Task.find({ isArchived: false, status: { $in: ["Pending", "In Progress"] }, dueAt: { $gt: now, $lte: cutoff } }).select("_id assignedTo company lead dueAt").lean();
 let created = 0;
 for (const task of tasks) {
  const result = await createNotification({
   recipient: task.assignedTo, task: task._id, company: task.company, lead: task.lead,
   type: "task_due_soon", title: "Task due soon",
   message: "One of your follow-up tasks is due within the next 24 hours.",
   dedupeKey: `task-due-soon:${task._id}:${new Date(task.dueAt).getTime()}`,
   metadata: { taskId: String(task._id) }
  });
  if (result.created) created += 1;
 }
 return { checked: tasks.length, created };
}
