import mongoose from "mongoose";

export const CAMPAIGN_STATUSES = ["Draft", "Scheduled", "Active", "Completed", "Archived"];
const criteriaSchema = new mongoose.Schema({
 industry: { type: String, trim: true, maxlength: 80, default: "" },
 location: { type: String, trim: true, maxlength: 120, default: "" },
 minIntentScore: { type: Number, min: 0, max: 100, default: 0 },
 companySizes: { type: [String], enum: ["Startup", "Small", "Medium", "Large", "Enterprise"], default: [] },
 accountStatuses: { type: [String], enum: ["Prospect", "Active", "Customer", "Inactive", "Churned"], default: ["Prospect", "Active"] }
}, { _id: false });
const campaignSchema = new mongoose.Schema({
 name: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
 description: { type: String, trim: true, maxlength: 2000, default: "" },
 targetCriteria: { type: criteriaSchema, required: true, default: () => ({}) },
 startsAt: { type: Date, required: true },
 endsAt: { type: Date, required: true },
 status: { type: String, enum: CAMPAIGN_STATUSES, default: "Draft", required: true, index: true },
 createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
 updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true, optimisticConcurrency: true });
campaignSchema.index({ status: 1, startsAt: 1, endsAt: 1 });
campaignSchema.index({ createdBy: 1, updatedAt: -1 });
export default mongoose.model("Campaign", campaignSchema);
