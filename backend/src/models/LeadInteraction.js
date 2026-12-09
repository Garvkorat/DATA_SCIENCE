import mongoose from "mongoose";
export const INTERACTION_TYPES = ["Call", "Email", "Meeting", "Note", "Demo", "Other"];
const interactionSchema = new mongoose.Schema({
 lead: { type: mongoose.Schema.Types.ObjectId, ref: "Lead", required: true, index: true },
 type: { type: String, enum: INTERACTION_TYPES, required: true },
 summary: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
 details: { type: String, trim: true, maxlength: 3000, default: "" },
 occurredAt: { type: Date, required: true, default: Date.now },
 createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });
interactionSchema.index({ lead: 1, occurredAt: -1 });
export default mongoose.model("LeadInteraction", interactionSchema);
