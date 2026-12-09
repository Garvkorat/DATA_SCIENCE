import mongoose from "mongoose";

export const LEAD_STAGES = ["New", "Contacted", "Qualified", "Proposal", "Negotiation", "Converted", "Lost"];
export const LEAD_PRIORITIES = ["Low", "Medium", "High"];

const stageEntrySchema = new mongoose.Schema({
 stage: { type: String, enum: LEAD_STAGES, required: true },
 changedAt: { type: Date, required: true, default: Date.now },
 changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
 note: { type: String, trim: true, maxlength: 500, default: "" }
}, { _id: false });

const leadSchema = new mongoose.Schema({
 title: { type: String, required: true, trim: true, minlength: 3, maxlength: 160 },
 description: { type: String, trim: true, maxlength: 4000, default: "" },
 company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
 contact: { type: mongoose.Schema.Types.ObjectId, ref: "Contact", required: true, index: true },
 assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
 teamId: { type: mongoose.Schema.Types.ObjectId, ref: "Team", default: null, index: true },
 status: { type: String, enum: LEAD_STAGES, default: "New", required: true, index: true },
 priority: { type: String, enum: LEAD_PRIORITIES, default: "Medium" },
 estimatedValue: { type: Number, min: 0, max: Number.MAX_SAFE_INTEGER, default: null },
 expectedCloseDate: { type: Date, default: null },
 source: { type: String, trim: true, maxlength: 80, default: "" },
 campaign: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign", default: null, index: true },
 campaignAccount: { type: mongoose.Schema.Types.ObjectId, ref: "CampaignAccount", default: null },
 campaignAttributionType: { type: String, enum: ["manual", "simulated", null], default: null },
 campaign: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign", default: null, index: true },
 campaignAccount: { type: mongoose.Schema.Types.ObjectId, ref: "CampaignAccount", default: null },
 campaignAttributionType: { type: String, enum: ["manual", "simulated", null], default: null },
 stageHistory: { type: [stageEntrySchema], default: [] },
 isArchived: { type: Boolean, default: false, index: true },
 createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
 updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true, optimisticConcurrency: true });
leadSchema.index({ assignedTo: 1, status: 1, isArchived: 1, updatedAt: -1 });
leadSchema.index({ teamId: 1, status: 1, isArchived: 1, updatedAt: -1 });
leadSchema.index({ company: 1, status: 1, isArchived: 1 });
leadSchema.index({ campaign: 1, status: 1, isArchived: 1 });
leadSchema.index({ campaign: 1, status: 1, isArchived: 1 });
export default mongoose.model("Lead", leadSchema);
