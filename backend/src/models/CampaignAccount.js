import mongoose from "mongoose";
const campaignAccountSchema = new mongoose.Schema({
 campaign: { type: mongoose.Schema.Types.ObjectId, ref: "Campaign", required: true, index: true },
 company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
 status: { type: String, enum: ["Active", "Removed"], default: "Active", required: true, index: true },
 selectedIntentScore: { type: Number, min: 0, max: 100, required: true },
 includesSimulatedIntentSignals: { type: Boolean, default: false },
 selectedAt: { type: Date, default: Date.now, required: true },
 removedAt: { type: Date, default: null }
}, { timestamps: true });
campaignAccountSchema.index({ campaign: 1, company: 1 }, { unique: true });
campaignAccountSchema.index({ campaign: 1, status: 1, selectedAt: -1 });
campaignAccountSchema.index({ company: 1, status: 1 });
export default mongoose.model("CampaignAccount", campaignAccountSchema);
