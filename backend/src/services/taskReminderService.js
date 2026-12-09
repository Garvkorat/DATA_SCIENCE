import Task from "../models/Task.js";
import { createNotification } from "./notificationService.js";
export function startTaskReminderWorker() {
 const run = async () => {
  try {
   const now = new Date(), horizon = new Date(now.getTime() + 24 * 60 * 60 * 1000);
   const tasks = await Task.find({ status: { $ne: "Completed" }, dueAt: { $gte: now, $lte: horizon } })
    .select("_id assignedTo company lead title dueAt").limit(500).lean();
   for (const task of tasks) {
    await createNotification({
     recipient: task.assignedTo, task: task._id, company: task.company, lead: task.lead,
     type: "task_due_soon", title: "Task due soon",
     message: task.title + " is due within the next 24 hours.",
     dedupeKey: "task-due-soon:" + task._id + ":" + new Date(task.dueAt).getTime(),
     metadata: { taskId: String(task._id), dueAt: task.dueAt }
    });
   }
  } catch (error) { console.error("Task reminder worker failed:", error.message); }
 };
 void run();
 const timer = setInterval(run, 5 * 60 * 1000);
 timer.unref();
 return () => clearInterval(timer);
}
