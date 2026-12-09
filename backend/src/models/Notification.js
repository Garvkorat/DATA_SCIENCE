import mongoose from "mongoose";
export const NOTIFICATION_TYPES = ["company_high_intent", "lead_assigned", "lead_status_changed", "task_assigned", "task_due_soon", "campaign_target_reached"];
const notificationSchema = new mongoose.Schema({
 recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
 actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
 company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", default: null, index: true },
 lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", default: null, index: true },
 task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null, index: true },
 campaign: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign", default: null },
 type: { type: String, enum: NOTIFICATION_TYPES, required: true },
 title: { type: String, required: true, trim: true, maxlength: 160 },
 message: { type: String, required: true, trim: true, maxlength: 500 },
 dedupeKey: { type: String, required: true, unique: true, maxlength: 220 },
 metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
 readAt: { type: Date, default: null }
}, { timestamps: true });
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, readAt: 1, createdAt: -1 });
export default mongoose.model("Notification", notificationSchema);
