import mongoose from "mongoose";
export const TASK_STATUSES = ["Pending", "In Progress", "Completed"];
export const TASK_PRIORITIES = ["Low", "Medium", "High"];
const taskSchema = new mongoose.Schema({
 title: { type: String, required: true, trim: true, minlength: 3, maxlength: 160 },
 description: { type: String, trim: true, maxlength: 3000, default: "" },
 company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", default: null, index: true },
 lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", default: null, index: true },
 assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
 assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
 teamId: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null, index: true },
 dueAt: { type: Date, required: true, index: true },
 status: { type: String, enum: TASK_STATUSES, default: "Pending", required: true, index: true },
 priority: { type: String, enum: TASK_PRIORITIES, default: "Medium", required: true },
 completedAt: { type: Date, default: null },
 assignedAt: { type: Date, default: Date.now },
 isArchived: { type: Boolean, default: false, index: true },
 createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
 updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true, optimisticConcurrency: true });
taskSchema.index({ assignedTo: 1, status: 1, dueAt: 1, isArchived: 1 });
taskSchema.index({ teamId: 1, status: 1, dueAt: 1, isArchived: 1 });
taskSchema.index({ isArchived: 1, status: 1, dueAt: 1 });
export default mongoose.model("Task", taskSchema);
