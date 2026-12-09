import mongoose from "mongoose";
import { ACTIVITY_EVENT_TYPES, ACTIVITY_PAGES } from "../utils/activityRules.js";

const activitySchema = new mongoose.Schema({
 company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", default: null, index: true },
 visitorId: { type: String, required: true, minlength: 16, maxlength: 80, index: true },
 sessionId: { type: String, required: true, minlength: 16, maxlength: 80, index: true },
 eventType: { type: String, enum: ACTIVITY_EVENT_TYPES, required: true, index: true },
 page: { type: String, enum: ACTIVITY_PAGES, required: true },
 // Snapshot from the server-owned event map. Never accepted from the browser.
 points: { type: Number, required: true, min: 0, max: 30 },
 idempotencyKey: { type: String, required: true, minlength: 16, maxlength: 100, unique: true },
 associationType: { type: String, enum: ["none", "simulated", "verified"], default: "none", required: true },
 eventAt: { type: Date, required: true, default: Date.now }
}, { timestamps: true, versionKey: false });

activitySchema.index({ company: 1, createdAt: -1 });
activitySchema.index({ visitorId: 1, sessionId: 1, createdAt: -1 });

export default mongoose.model("Activity", activitySchema);
